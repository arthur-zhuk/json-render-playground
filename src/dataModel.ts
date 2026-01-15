export type DataSeed = {
  vehicle: {
    model: string
    nickname: string
    status: string
    location: string
    eta: string
    batteryPercent: number
    rangeMiles: number
    cabinTemp: number
    charging: boolean
  }
  settings: {
    sentryMode: boolean
    cabinOverheatProtection: boolean
    lockSound: boolean
    chargeLimit: number
    driverProfile: {
      name: string
      seatHeight: number
      seatDistance: number
      seatBackTilt: number
      steeringPosition: number
      mirrorTilt: number
    }
  }
  climate: {
    targetTemp: number
    seatHeat: number
    steeringHeat: boolean
  }
}

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))

export const buildDataSeed = (): DataSeed => {
  const batteryPercent = clamp(Math.round(40 + Math.random() * 55), 20, 95)
  const rangeMiles = Math.round(120 + Math.random() * 160)
  const cabinTemp = Number((64 + Math.random() * 10).toFixed(1))
  return {
    vehicle: {
      model: 'Model Y',
      nickname: 'Aurora',
      status: batteryPercent > 80 ? 'Ready to go' : 'Standby',
      location: 'Union Square, SF',
      eta: '12 min',
      batteryPercent,
      rangeMiles,
      cabinTemp,
      charging: batteryPercent < 85,
    },
    settings: {
      sentryMode: true,
      cabinOverheatProtection: true,
    lockSound: false,
    chargeLimit: 85,
    driverProfile: {
      name: 'Ari Lane',
      seatHeight: 6,
      seatDistance: 42,
      seatBackTilt: 12,
      steeringPosition: 8,
      mirrorTilt: 4,
    },
  },
    climate: {
      targetTemp: 70,
      seatHeat: 2,
      steeringHeat: true,
    },
  }
}
