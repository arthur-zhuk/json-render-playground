import 'dotenv/config'
import cors from 'cors'
import express, { type Request, type Response } from 'express'
import OpenAI from 'openai'
import { catalog, catalogPrompt } from '../src/catalog'
import { buildDataSeed } from '../src/dataModel'

const app = express()
app.use(cors())
app.use(express.json({ limit: '1mb' }))

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

const port = Number(process.env.PORT ?? 8787)

const componentSchema = [
  'Screen: { title: string, subtitle?: string } (has children)',
  'Section: { title?: string } (has children)',
  'Row: {} (has children)',
  'Grid: { columns: number 2-3 } (has children)',
  'Stat: { label: string, valuePath: string, format?: "percent" | "number" | "temperature" | "distance", unit?: string }',
  'StatusPill: { text: string, tone?: "good" | "warn" | "alert" }',
  'Toggle: { label: string, valuePath: string }',
  'Slider: { label: string, valuePath: string, min: number, max: number, unit?: string }',
  'VehicleCard: { model: string, nickname?: string, status: string }',
  'MapPreview: { locationPath: string, etaPath?: string }',
  'ListItem: { label: string, detail?: string, detailPath?: string }',
  'ActionButton: { label: string, action: Action }',
  'Divider: {}',
].join('\n')

const actionSchema = [
  'Action: { name: "refresh_vehicle" | "ping_vehicle", params?: object, confirm?: { title: string, message: string, confirmLabel?: string, cancelLabel?: string, variant?: "default" | "danger" }, onSuccess?: { set?: Record<string, unknown> }, onError?: { set?: Record<string, unknown> } }',
].join('\n')

const escapeJsonPointer = (value: string) =>
  value.replace(/~/g, '~0').replace(/\//g, '~1')

const streamTreeAsPatches = (res: Response, tree: unknown) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  res.setHeader('Cache-Control', 'no-cache, no-transform')
  res.setHeader('Connection', 'keep-alive')

  const writeLine = (patch: unknown) => {
    res.write(`${JSON.stringify(patch)}\n`)
  }

  const parsed = tree as { root: string; elements: Record<string, unknown> }
  writeLine({ op: 'set', path: '/root', value: parsed.root })
  for (const [key, element] of Object.entries(parsed.elements)) {
    writeLine({ op: 'set', path: `/elements/${escapeJsonPointer(key)}`, value: element })
  }

  res.end()
}

app.post('/api/generate', async (req: Request, res: Response) => {
  if (!process.env.OPENAI_API_KEY) {
    res.status(500).json({ error: 'Missing OPENAI_API_KEY on the server.' })
    return
  }

  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : ''
  if (!prompt) {
    res.status(400).json({ error: 'Missing prompt.' })
    return
  }

  const dataModel = req.body?.context?.dataModel ?? buildDataSeed()
  const model = process.env.OPENAI_MODEL ?? 'gpt-4.1-mini'

  const system = [
    'You generate JSON UI trees for a Tesla companion app.',
    'Return only a JSON object that matches the UITree structure:',
    '{ root: string, elements: Record<string, { key, type, props, children?: string[] }> }.',
    'All element keys must be unique, short, and URL-safe. Do not include markdown.',
    'Children must reference element keys. Use at most 20 elements.',
    'Only use components and actions from the catalog.',
    'Make layouts look like a Tesla mobile app: clean, minimal, status-forward.',
    'Use Slider for adjustable settings like seat position or steering.',
    '',
    'Component prop schema:',
    componentSchema,
    '',
    'Action schema:',
    actionSchema,
    '',
    'Data model available for valuePath (JSON Pointer):',
    JSON.stringify(dataModel, null, 2),
    '',
    'Catalog:',
    catalogPrompt,
  ].join('\n')

  try {
    const response = await client.responses.create({
      model,
      input: [
        { role: 'system', content: system },
        { role: 'user', content: prompt },
      ],
      text: { format: { type: 'json_object' } },
      temperature: 0.2,
      max_output_tokens: 900,
    })

    const text = response.output_text ?? ''

    if (!text) {
      res.status(502).json({ error: 'Model response was empty.' })
      return
    }

    const tree = typeof text === 'string' ? JSON.parse(text) : text
    const validation = catalog.validateTree(tree)
    if (!validation.success) {
      res.status(422).json({
        error: 'Model returned an invalid UI tree.',
        details: validation.error?.issues ?? [],
      })
      return
    }

    streamTreeAsPatches(res, tree)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    res.status(500).json({ error: message })
  }
})

app.listen(port, () => {
  console.log(`json-render API running on http://localhost:${port}`)
})
