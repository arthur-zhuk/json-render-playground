import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import {
  ActionProvider,
  ConfirmDialog,
  DataProvider,
  Renderer,
  VisibilityProvider,
  flatToTree,
  useActions,
  useDataBinding,
  useDataValue,
  useUIStream,
} from '@json-render/react'
import { setByPath, type Action, type UITree } from '@json-render/core'
import { buildDataSeed, type DataSeed } from './dataModel'
import './App.css'

type Message = {
  role: 'user' | 'assistant'
  text: string
}

type Toast = {
  id: string
  title: string
  detail: string
}

type ScreenId = 'home' | 'controls' | 'climate' | 'driver' | 'assistant'

const initialMessages: Message[] = [
  {
    role: 'assistant',
    text: 'Tell me the setting you cannot find and I will render it.',
  },
]

const homeTree: UITree = flatToTree([
  {
    key: 'root',
    type: 'Screen',
    props: { title: 'Model Y', subtitle: 'Aurora · Parked' },
  },
  {
    key: 'status',
    type: 'StatusPill',
    props: { text: 'Battery 71% · 248 mi', tone: 'good' },
    parentKey: 'root',
  },
  {
    key: 'vehicle-card',
    type: 'VehicleCard',
    props: { model: 'Model Y', nickname: 'Aurora', status: 'Parked' },
    parentKey: 'root',
  },
  { key: 'grid', type: 'Grid', props: { columns: 3 }, parentKey: 'root' },
  {
    key: 'stat-1',
    type: 'Stat',
    props: {
      label: 'Battery',
      valuePath: '/vehicle/batteryPercent',
      format: 'percent',
    },
    parentKey: 'grid',
  },
  {
    key: 'stat-2',
    type: 'Stat',
    props: {
      label: 'Range',
      valuePath: '/vehicle/rangeMiles',
      format: 'distance',
      unit: 'mi',
    },
    parentKey: 'grid',
  },
  {
    key: 'stat-3',
    type: 'Stat',
    props: {
      label: 'Cabin',
      valuePath: '/vehicle/cabinTemp',
      format: 'temperature',
      unit: 'F',
    },
    parentKey: 'grid',
  },
  { key: 'quick', type: 'Section', props: { title: 'Quick actions' }, parentKey: 'root' },
  { key: 'quick-row', type: 'Row', props: {}, parentKey: 'quick' },
  {
    key: 'action-1',
    type: 'ActionButton',
    props: { label: 'Unlock', action: { name: 'unlock_vehicle' } },
    parentKey: 'quick-row',
  },
  {
    key: 'action-2',
    type: 'ActionButton',
    props: { label: 'Start climate', action: { name: 'start_climate' } },
    parentKey: 'quick-row',
  },
  {
    key: 'action-3',
    type: 'ActionButton',
    props: { label: 'Open trunk', action: { name: 'open_trunk' } },
    parentKey: 'quick-row',
  },
  {
    key: 'shortcuts',
    type: 'Section',
    props: { title: 'Shortcuts' },
    parentKey: 'root',
  },
  {
    key: 'shortcut-1',
    type: 'MenuItem',
    props: { icon: 'controls', label: 'Controls', detail: 'Locks, security' },
    parentKey: 'shortcuts',
  },
  {
    key: 'shortcut-2',
    type: 'MenuItem',
    props: { icon: 'climate', label: 'Climate', detail: 'Cabin, seats' },
    parentKey: 'shortcuts',
  },
  {
    key: 'shortcut-3',
    type: 'MenuItem',
    props: { icon: 'driver', label: 'Driver profile', detail: 'Seats, mirrors' },
    parentKey: 'shortcuts',
  },
  {
    key: 'shortcut-4',
    type: 'MenuItem',
    props: { icon: 'charging', label: 'Charging', detail: 'Limits, schedule' },
    parentKey: 'shortcuts',
  },
])

const controlsTree: UITree = flatToTree([
  {
    key: 'root',
    type: 'Screen',
    props: { title: 'Controls', subtitle: 'Security and vehicle access' },
  },
  { key: 'security', type: 'Section', props: { title: 'Security' }, parentKey: 'root' },
  {
    key: 'toggle-1',
    type: 'Toggle',
    props: { label: 'Sentry mode', valuePath: '/settings/sentryMode' },
    parentKey: 'security',
  },
  {
    key: 'toggle-2',
    type: 'Toggle',
    props: {
      label: 'Cabin overheat protection',
      valuePath: '/settings/cabinOverheatProtection',
    },
    parentKey: 'security',
  },
  {
    key: 'toggle-3',
    type: 'Toggle',
    props: { label: 'Lock sound', valuePath: '/settings/lockSound' },
    parentKey: 'security',
  },
  { key: 'charging', type: 'Section', props: { title: 'Charging' }, parentKey: 'root' },
  {
    key: 'charge-limit',
    type: 'Slider',
    props: {
      label: 'Charge limit',
      valuePath: '/settings/chargeLimit',
      min: 50,
      max: 100,
      unit: '%',
    },
    parentKey: 'charging',
  },
  { key: 'vehicle', type: 'Section', props: { title: 'Vehicle' }, parentKey: 'root' },
  {
    key: 'vehicle-1',
    type: 'MenuItem',
    props: { icon: 'safety', label: 'Safety & security', detail: 'All clear' },
    parentKey: 'vehicle',
  },
  {
    key: 'vehicle-2',
    type: 'MenuItem',
    props: { icon: 'controls', label: 'Locks', detail: 'Locked' },
    parentKey: 'vehicle',
  },
])

const climateTree: UITree = flatToTree([
  {
    key: 'root',
    type: 'Screen',
    props: { title: 'Climate', subtitle: 'Cabin comfort' },
  },
  {
    key: 'climate-pill',
    type: 'StatusPill',
    props: { text: 'Cabin ready in 2 min', tone: 'warn' },
    parentKey: 'root',
  },
  { key: 'climate', type: 'Section', props: { title: 'Temperature' }, parentKey: 'root' },
  {
    key: 'climate-temp',
    type: 'Slider',
    props: {
      label: 'Target temperature',
      valuePath: '/climate/targetTemp',
      min: 60,
      max: 80,
      unit: '°F',
    },
    parentKey: 'climate',
  },
  {
    key: 'climate-seat',
    type: 'Slider',
    props: {
      label: 'Seat heat',
      valuePath: '/climate/seatHeat',
      min: 0,
      max: 3,
    },
    parentKey: 'climate',
  },
  {
    key: 'climate-steering',
    type: 'Toggle',
    props: { label: 'Steering heat', valuePath: '/climate/steeringHeat' },
    parentKey: 'climate',
  },
  { key: 'airflow', type: 'Section', props: { title: 'Airflow' }, parentKey: 'root' },
  {
    key: 'airflow-1',
    type: 'MenuItem',
    props: { icon: 'climate', label: 'Air distribution', detail: 'Auto' },
    parentKey: 'airflow',
  },
])

const driverTree: UITree = flatToTree([
  {
    key: 'root',
    type: 'Screen',
    props: { title: 'Driver profile', subtitle: 'Personalize your ride' },
  },
  {
    key: 'driver-name',
    type: 'ListItem',
    props: { label: 'Profile', detailPath: '/settings/driverProfile/name' },
    parentKey: 'root',
  },
  { key: 'seat', type: 'Section', props: { title: 'Seating' }, parentKey: 'root' },
  {
    key: 'seat-height',
    type: 'Slider',
    props: {
      label: 'Seat height',
      valuePath: '/settings/driverProfile/seatHeight',
      min: 0,
      max: 10,
      unit: ' in',
    },
    parentKey: 'seat',
  },
  {
    key: 'seat-distance',
    type: 'Slider',
    props: {
      label: 'Seat distance',
      valuePath: '/settings/driverProfile/seatDistance',
      min: 30,
      max: 50,
      unit: ' in',
    },
    parentKey: 'seat',
  },
  {
    key: 'seat-tilt',
    type: 'Slider',
    props: {
      label: 'Seat back tilt',
      valuePath: '/settings/driverProfile/seatBackTilt',
      min: 0,
      max: 30,
      unit: '°',
    },
    parentKey: 'seat',
  },
  { key: 'steering', type: 'Section', props: { title: 'Steering' }, parentKey: 'root' },
  {
    key: 'steering-position',
    type: 'Slider',
    props: {
      label: 'Steering position',
      valuePath: '/settings/driverProfile/steeringPosition',
      min: 0,
      max: 15,
    },
    parentKey: 'steering',
  },
  {
    key: 'mirror-tilt',
    type: 'Slider',
    props: {
      label: 'Mirror tilt',
      valuePath: '/settings/driverProfile/mirrorTilt',
      min: 0,
      max: 10,
    },
    parentKey: 'steering',
  },
])

const assistantFallbackTree: UITree = flatToTree([
  {
    key: 'root',
    type: 'Screen',
    props: { title: 'Assistant', subtitle: 'Ask for any setting to render it.' },
  },
  {
    key: 'assistant-section',
    type: 'Section',
    props: { title: 'Try asking' },
    parentKey: 'root',
  },
  {
    key: 'assistant-1',
    type: 'MenuItem',
    props: { icon: 'assistant', label: 'Turn on seat heater', detail: 'Climate' },
    parentKey: 'assistant-section',
  },
  {
    key: 'assistant-2',
    type: 'MenuItem',
    props: { icon: 'controls', label: 'Enable sentry mode', detail: 'Security' },
    parentKey: 'assistant-section',
  },
  {
    key: 'assistant-3',
    type: 'MenuItem',
    props: { icon: 'driver', label: 'Adjust seat height', detail: 'Driver' },
    parentKey: 'assistant-section',
  },
])

const screenTrees: Record<Exclude<ScreenId, 'assistant'>, UITree> = {
  home: homeTree,
  controls: controlsTree,
  climate: climateTree,
  driver: driverTree,
}

const STORAGE_KEY = 'tesla-companion-data'

const loadPersistedData = (): DataSeed => {
  if (typeof window === 'undefined') {
    return buildDataSeed()
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return buildDataSeed()
    }
    return JSON.parse(raw) as DataSeed
  } catch {
    return buildDataSeed()
  }
}

const persistData = (data: DataSeed) => {
  if (typeof window === 'undefined') {
    return
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Ignore storage write failures to keep UI responsive.
  }
}

const iconPaths: Record<string, ReactNode> = {
  home: <path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z" />,
  controls: (
    <>
      <path d="M4 7h10" />
      <path d="M4 17h16" />
      <path d="M14 7h6" />
      <path d="M10 17h0" />
      <circle cx="12" cy="7" r="2" />
      <circle cx="8" cy="17" r="2" />
    </>
  ),
  climate: (
    <>
      <path d="M12 3v12" />
      <circle cx="12" cy="17" r="4" />
      <path d="M16.5 12.5l3 1.5" />
      <path d="M7.5 12.5l-3 1.5" />
    </>
  ),
  driver: (
    <>
      <circle cx="12" cy="8" r="3" />
      <path d="M6 20c1.5-3.5 10.5-3.5 12 0" />
    </>
  ),
  assistant: (
    <>
      <rect x="4" y="5" width="16" height="12" rx="4" />
      <path d="M9 10h6" />
      <path d="M12 13v0" />
    </>
  ),
  safety: (
    <>
      <path d="M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
  charging: (
    <>
      <path d="M11 3L6 13h6l-1 8 7-12h-6l1-6z" />
    </>
  ),
}

const AppIcon = ({ name, size = 18 }: { name: string; size?: number }) => {
  const path = iconPaths[name]
  if (!path) {
    return null
  }

  return (
    <svg
      className="app-icon"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {path}
    </svg>
  )
}

const registry = {
  Screen: ({
    element,
    children,
  }: {
    element: { props: { title: string; subtitle?: string } }
    children?: ReactNode
  }) => (
    <section className="surface screen">
      <header className="surface-header">
        <p className="surface-eyebrow">Tesla</p>
        <h2>{element.props.title}</h2>
        {element.props.subtitle ? <p>{element.props.subtitle}</p> : null}
      </header>
      <div className="surface-body">{children}</div>
    </section>
  ),
  Section: ({
    element,
    children,
  }: {
    element: { props: { title?: string } }
    children?: ReactNode
  }) => (
    <div className="section">
      {element.props.title ? <h3>{element.props.title}</h3> : null}
      <div className="stack">{children}</div>
    </div>
  ),
  Row: ({ children }: { children?: ReactNode }) => (
    <div className="row">{children}</div>
  ),
  Grid: ({
    element,
    children,
  }: {
    element: { props: { columns: number } }
    children?: ReactNode
  }) => {
    const style = {
      ['--grid-columns' as string]: String(element.props.columns),
    } as CSSProperties
    return (
      <div className="grid" style={style}>
        {children}
      </div>
    )
  },
  Stat: ({
    element,
  }: {
    element: {
      props: { label: string; valuePath: string; format?: string; unit?: string }
    }
  }) => {
    const value = useDataValue<number>(element.props.valuePath)
    return (
      <div className="stat">
        <p className="stat-label">{element.props.label}</p>
        <p className="stat-value">
          {formatValue(value, element.props.format, element.props.unit)}
        </p>
      </div>
    )
  },
  StatusPill: ({
    element,
  }: {
    element: { props: { text: string; tone: 'good' | 'warn' | 'alert' } }
  }) => (
    <span className={`pill pill-${element.props.tone}`}>{element.props.text}</span>
  ),
  Toggle: ({
    element,
  }: {
    element: { props: { label: string; valuePath: string } }
  }) => {
    const [value, setValue] = useDataBinding<boolean>(element.props.valuePath)
    return (
      <button
        type="button"
        className="toggle"
        onClick={() => setValue(!value)}
        aria-pressed={Boolean(value)}
      >
        <span>{element.props.label}</span>
        <div className={`toggle-track ${value ? 'on' : 'off'}`}>
          <span className="toggle-thumb" />
        </div>
      </button>
    )
  },
  Slider: ({
    element,
  }: {
    element: { props: { label: string; valuePath: string; min: number; max: number; unit?: string } }
  }) => {
    const [value, setValue] = useDataBinding<number>(element.props.valuePath)
    const percent =
      value === undefined
        ? 0
        : ((value - element.props.min) / (element.props.max - element.props.min)) * 100
    return (
      <div className="slider">
        <div className="slider-row">
          <span>{element.props.label}</span>
          <span className="slider-value">
            {value ?? '--'}
            {element.props.unit ?? ''}
          </span>
        </div>
        <div className="slider-track">
          <div className="slider-fill" style={{ width: `${percent}%` }} />
        </div>
        <input
          className="slider-input"
          type="range"
          min={element.props.min}
          max={element.props.max}
          step={1}
          value={value ?? element.props.min}
          onChange={(event) => setValue(Number(event.target.value))}
        />
      </div>
    )
  },
  VehicleCard: ({
    element,
  }: {
    element: { props: { model: string; nickname?: string; status: string } }
  }) => (
    <div className="vehicle-card">
      <div>
        <p className="vehicle-model">{element.props.model}</p>
        {element.props.nickname ? (
          <h4>{element.props.nickname}</h4>
        ) : (
          <h4>Vehicle</h4>
        )}
      </div>
      <span className="vehicle-status">{element.props.status}</span>
    </div>
  ),
  MapPreview: ({
    element,
  }: {
    element: { props: { locationPath: string; etaPath?: string } }
  }) => (
    <MapPreviewBlock
      locationPath={element.props.locationPath}
      etaPath={element.props.etaPath}
    />
  ),
  ListItem: ({
    element,
  }: {
    element: { props: { label: string; detail?: string; detailPath?: string } }
  }) => {
    const dynamicDetail = element.props.detailPath
      ? useDataValue<string>(element.props.detailPath)
      : undefined
    return (
      <div className="list-item">
        <span>{element.props.label}</span>
        {dynamicDetail ? (
          <span>{dynamicDetail}</span>
        ) : element.props.detail ? (
          <span>{element.props.detail}</span>
        ) : null}
      </div>
    )
  },
  MenuItem: ({
    element,
  }: {
    element: { props: { label: string; detail?: string; icon?: string } }
  }) => (
    <div className="menu-item">
      <div className="menu-item-left">
        {element.props.icon ? <AppIcon name={element.props.icon} /> : null}
        <span>{element.props.label}</span>
      </div>
      <div className="menu-item-right">
        {element.props.detail ? <span>{element.props.detail}</span> : null}
        <span className="menu-item-chevron">&gt;</span>
      </div>
    </div>
  ),
  ActionButton: ({
    element,
    onAction,
  }: {
    element: { props: { label: string; action: Action } }
    onAction?: (action: Action) => void
  }) => {
    const { loadingActions } = useActions()
    const isLoading = loadingActions.has(element.props.action.name)
    return (
      <button
        className="action-button"
        onClick={() => onAction?.(element.props.action)}
        disabled={isLoading}
      >
        {isLoading ? 'Working...' : element.props.label}
      </button>
    )
  },
  Divider: () => <div className="divider" />,
}

const MapPreviewBlock = ({
  locationPath,
  etaPath,
}: {
  locationPath: string
  etaPath?: string
}) => {
  const location = useDataValue<string>(locationPath)
  const eta = etaPath ? useDataValue<string | undefined>(etaPath) : undefined
  return (
    <div className="map-preview">
      <div className="map-chip">Map preview</div>
      <p>{location ?? 'Unknown location'}</p>
      {eta ? <span>ETA {eta}</span> : null}
    </div>
  )
}

const toastRegistry: Record<
  string,
  { label: string; format: 'toggle' | 'percent' | 'temp' | 'level' | 'degrees' | 'number'; unit?: string }
> = {
  '/settings/sentryMode': { label: 'Sentry mode', format: 'toggle' },
  '/settings/cabinOverheatProtection': {
    label: 'Cabin overheat protection',
    format: 'toggle',
  },
  '/settings/lockSound': { label: 'Lock sound', format: 'toggle' },
  '/settings/chargeLimit': { label: 'Charge limit', format: 'percent' },
  '/settings/driverProfile/seatHeight': { label: 'Seat height', format: 'number', unit: ' in' },
  '/settings/driverProfile/seatDistance': { label: 'Seat distance', format: 'number', unit: ' in' },
  '/settings/driverProfile/seatBackTilt': { label: 'Seat back tilt', format: 'degrees' },
  '/settings/driverProfile/steeringPosition': { label: 'Steering position', format: 'number' },
  '/settings/driverProfile/mirrorTilt': { label: 'Mirror tilt', format: 'number' },
  '/climate/targetTemp': { label: 'Target temperature', format: 'temp' },
  '/climate/seatHeat': { label: 'Seat heat', format: 'level' },
  '/climate/steeringHeat': { label: 'Steering heat', format: 'toggle' },
}

const formatToastValue = (format: string, value: unknown, unit?: string) => {
  if (value === undefined || value === null) {
    return '--'
  }

  if (format === 'toggle') {
    return value ? 'On' : 'Off'
  }

  if (format === 'percent' && typeof value === 'number') {
    return `${Math.round(value)}%`
  }

  if (format === 'temp' && typeof value === 'number') {
    return `${Math.round(value)}°F`
  }

  if (format === 'degrees' && typeof value === 'number') {
    return `${Math.round(value)}°`
  }

  if (format === 'level' && typeof value === 'number') {
    return `Level ${Math.round(value)}`
  }

  if (typeof value === 'number') {
    return `${Math.round(value)}${unit ?? ''}`
  }

  return `${value}`
}

const formatValue = (value?: number, format?: string, unit?: string) => {
  if (value === undefined || value === null) {
    return '--'
  }

  if (format === 'percent') {
    return `${Math.round(value * 100)}%`
  }

  if (format === 'temperature') {
    return `${Math.round(value)}°${unit ?? 'F'}`
  }

  if (format === 'distance') {
    return `${Math.round(value)} ${unit ?? 'mi'}`
  }

  return new Intl.NumberFormat('en-US').format(value)
}

const ActionConfirm = () => {
  const { pendingConfirmation, confirm, cancel } = useActions()
  if (!pendingConfirmation?.action.confirm) {
    return null
  }

  return (
    <ConfirmDialog
      confirm={pendingConfirmation.action.confirm}
      onConfirm={confirm}
      onCancel={cancel}
    />
  )
}

function App() {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [input, setInput] = useState('')
  const [toasts, setToasts] = useState<Toast[]>([])
  const [activeScreen, setActiveScreen] = useState<ScreenId>('home')
  const [dataSeed, setDataSeed] = useState<DataSeed>(() => {
    const initial = loadPersistedData()
    persistData(initial)
    return initial
  })
  const toastTimers = useRef(new Map<string, number>())

  const updateLastAssistant = useCallback((text: string) => {
    setMessages((prev) => {
      const next = [...prev]
      for (let index = next.length - 1; index >= 0; index -= 1) {
        if (next[index].role === 'assistant') {
          next[index] = { role: 'assistant', text }
          return next
        }
      }
      return [...next, { role: 'assistant', text }]
    })
  }, [])

  const { tree, isStreaming, error, send } = useUIStream({
    api: '/api/generate',
    onComplete: () => updateLastAssistant('Setting ready. Want another?'),
    onError: () => updateLastAssistant('Generation failed. Check the API server.'),
  })

  const actionHandlers = useMemo(
    () => ({
      refresh_vehicle: async () => new Promise((resolve) => setTimeout(resolve, 450)),
      ping_vehicle: async () => new Promise((resolve) => setTimeout(resolve, 350)),
      unlock_vehicle: async () => new Promise((resolve) => setTimeout(resolve, 450)),
      start_climate: async () => new Promise((resolve) => setTimeout(resolve, 450)),
      open_trunk: async () => new Promise((resolve) => setTimeout(resolve, 450)),
    }),
    [],
  )

  const addToast = useCallback((toast: Toast) => {
    setToasts((prev) => [...prev, toast].slice(-3))
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== toast.id))
    }, 2600)
  }, [])

  const scheduleToast = useCallback(
    (path: string, value: unknown) => {
      const config = toastRegistry[path]
      if (!config) {
        return
      }

      const existing = toastTimers.current.get(path)
      if (existing) {
        window.clearTimeout(existing)
      }

      const timeout = window.setTimeout(() => {
        const formatted = formatToastValue(config.format, value, config.unit)
        addToast({
          id: `${path}-${Date.now()}`,
          title: 'Saved to vehicle',
          detail: `${config.label} · ${formatted}`,
        })
        toastTimers.current.delete(path)
      }, 420)

      toastTimers.current.set(path, timeout)
    },
    [addToast],
  )

  const sendPrompt = useCallback(async () => {
    const trimmed = input.trim()
    if (!trimmed || isStreaming) {
      return
    }

    setActiveScreen('assistant')
    setMessages((prev) => [
      ...prev,
      { role: 'user', text: trimmed },
      { role: 'assistant', text: 'Generating...' },
    ])
    setInput('')
    await send(trimmed, { dataModel: dataSeed })
  }, [dataSeed, input, isStreaming, send])

  const activeTree =
    activeScreen === 'assistant'
      ? tree && tree.root
        ? tree
        : assistantFallbackTree
      : screenTrees[activeScreen]

  const navItems: Array<{ id: ScreenId; label: string; icon: string }> = [
    { id: 'home', label: 'Home', icon: 'home' },
    { id: 'controls', label: 'Controls', icon: 'controls' },
    { id: 'climate', label: 'Climate', icon: 'climate' },
    { id: 'driver', label: 'Driver', icon: 'driver' },
    { id: 'assistant', label: 'Ask', icon: 'assistant' },
  ]

  return (
    <div className="app">
      <div className="phone-shell">
        <header className="app-topbar">
          <span className="topbar-title">Tesla</span>
          <span className="topbar-status">{isStreaming ? 'Listening' : 'Connected'}</span>
        </header>

        <div className="render-area">
          <DataProvider
            initialData={dataSeed}
            onDataChange={(path, value) => {
              setDataSeed((prev) => {
                const next = { ...prev }
                setByPath(next, path, value)
                persistData(next)
                return next
              })
              scheduleToast(path, value)
            }}
          >
            <VisibilityProvider>
              <ActionProvider handlers={actionHandlers}>
                <Renderer tree={activeTree} registry={registry} loading={isStreaming} />
                <ActionConfirm />
              </ActionProvider>
            </VisibilityProvider>
          </DataProvider>
        </div>

        <div className="prompt-dock">
          <div className="prompt-log">
            {messages.map((message, index) => (
              <div key={`${message.role}-${index}`} className={`message ${message.role}`}>
                <span>{message.text}</span>
              </div>
            ))}
            {error ? <p className="chat-error">{error.message}</p> : null}
          </div>
          <div className="chat-input">
            <input
              type="text"
              placeholder='Try "I cannot find seat heater" or "open driver profile"...'
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  void sendPrompt()
                }
              }}
            />
            <button type="button" onClick={() => void sendPrompt()}>
              Ask
            </button>
          </div>
        </div>

        <nav className="bottom-nav" aria-label="Tesla app navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-button ${activeScreen === item.id ? 'active' : ''}`}
              onClick={() => setActiveScreen(item.id)}
            >
              <AppIcon name={item.icon} size={20} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map((toast) => (
            <div key={toast.id} className="toast">
              <p>{toast.title}</p>
              <span>{toast.detail}</span>
            </div>
          ))}
        </div>

        <div className="app-watermark">Tesla app prototype</div>
      </div>
    </div>
  )
}

export default App
