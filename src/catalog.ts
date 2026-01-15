import { ActionSchema, createCatalog, generateCatalogPrompt } from '@json-render/core'
import { z } from 'zod'

export const catalog = createCatalog({
  name: 'Tesla Companion UI',
  components: {
    Screen: {
      props: z.object({
        title: z.string(),
        subtitle: z.string().optional(),
      }),
      hasChildren: true,
    },
    Section: {
      props: z.object({
        title: z.string().optional(),
      }),
      hasChildren: true,
    },
    Row: {
      props: z.object({}),
      hasChildren: true,
    },
    Grid: {
      props: z.object({
        columns: z.number().min(2).max(3).default(2),
      }),
      hasChildren: true,
    },
    Stat: {
      props: z.object({
        label: z.string(),
        valuePath: z.string(),
        format: z.enum(['percent', 'number', 'temperature', 'distance']).optional(),
        unit: z.string().optional(),
      }),
    },
    StatusPill: {
      props: z.object({
        text: z.string(),
        tone: z.enum(['good', 'warn', 'alert']).default('good'),
      }),
    },
    Toggle: {
      props: z.object({
        label: z.string(),
        valuePath: z.string(),
      }),
    },
    Slider: {
      props: z.object({
        label: z.string(),
        valuePath: z.string(),
        min: z.number(),
        max: z.number(),
        unit: z.string().optional(),
      }),
    },
    VehicleCard: {
      props: z.object({
        model: z.string(),
        nickname: z.string().optional(),
        status: z.string(),
      }),
    },
    MapPreview: {
      props: z.object({
        locationPath: z.string(),
        etaPath: z.string().optional(),
      }),
    },
    ListItem: {
      props: z.object({
        label: z.string(),
        detail: z.string().optional(),
        detailPath: z.string().optional(),
      }),
    },
    MenuItem: {
      props: z.object({
        label: z.string(),
        detail: z.string().optional(),
        icon: z.string().optional(),
      }),
    },
    ActionButton: {
      props: z.object({
        label: z.string(),
        action: ActionSchema,
      }),
    },
    Divider: {
      props: z.object({}),
    },
  },
  actions: {
    refresh_vehicle: { description: 'Refresh vehicle status' },
    ping_vehicle: { description: 'Ping the vehicle for updates' },
    unlock_vehicle: { description: 'Unlock the vehicle doors' },
    start_climate: { description: 'Start cabin climate' },
    open_trunk: { description: 'Open the rear trunk' },
  },
})

export const catalogPrompt = generateCatalogPrompt(catalog)
