import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import { produce } from 'immer'

interface AddCountryState {
  isoCode: string | undefined
  official: string | undefined
  steps: boolean[]
}

interface AddCountryStore extends AddCountryState {
  recordStep1: (state: any, solved: boolean) => void
}

interface AddAreaState {
  name: string
  shortCode?: string
  refContext: string
  refContextData: {
    latlng: number[]
    countryCode: string
  }
  refAreaName: string
  refAreaData: string
  steps: boolean[]
}

interface AddAreaStore extends AddAreaState {
  recordStep1a: (name: string, lnglat: number[], countryCode: string) => void
  resetLocation: () => void
  recordStep1b: (name: string, data: string) => void
  resetStep1b: () => void
  recordStep2: (complete: boolean) => void
  recordStepFinal: () => void
  resetStepFinal: () => void
  resetAll: () => void
}

const INITIAL_COUNTRY_STATE: AddCountryState = {
  isoCode: undefined,
  official: undefined,
  steps: [false]
}

const INITIAL_AREA_STATE: AddAreaState = {
  name: '',
  refContext: '',
  refContextData: {
    latlng: [0, 0],
    countryCode: ''
  },
  refAreaName: '',
  refAreaData: '',
  steps: [false, false, false]
}

const COUNTRY_OPTIONS = {
  name: 'addCountry',
  enabled: process?.env?.NEXT_PUBLIC_DEVTOOLS_ENABLED === 'true'
}

const AREA_OPTIONS = {
  name: 'addArea',
  enabled: process?.env?.NEXT_PUBLIC_DEVTOOLS_ENABLED === 'true'
}

export const useAddCountryStore = create<AddCountryStore>()(devtools((set, get) => ({
  ...INITIAL_COUNTRY_STATE,

  recordStep1: (state: any, solved: boolean) => {
    set({
      isoCode: state.isoCode,
      official: state.official,
      steps: [true]
    }, false, 'recordStep1')
  }
}), COUNTRY_OPTIONS))

export const useAddAreaStore = create<AddAreaStore>()(devtools((set, get) => ({
  ...INITIAL_AREA_STATE,

  recordStep1a: (name: string, lnglat: number[], countryCode: string) => {
    set(produce((draft: AddAreaState) => {
      draft.refContext = name
      draft.refContextData = {
        latlng: [lnglat[1], lnglat[0]],
        countryCode
      }
      draft.steps[0] = true
    }), false, 'recordStep1a')
  },

  resetLocation: () => {
    set(produce((draft: AddAreaState) => {
      draft.refContext = ''
      draft.refContextData = {
        latlng: [0, 0],
        countryCode: ''
      }
      draft.steps[0] = false
      draft.refAreaName = ''
      draft.refAreaData = ''
    }), false, 'resetLocation')
  },

  recordStep1b: (name: string, data: string) => {
    set(produce((draft: AddAreaState) => {
      draft.refAreaName = name
      draft.refAreaData = data
    }), false, 'recordStep1b')
  },

  resetStep1b: () => {
    set(produce((draft: AddAreaState) => {
      draft.refAreaName = ''
      draft.refAreaData = ''
    }), false, 'resetStep1b')
  },

  recordStep2: (complete: boolean) => {
    set(produce((draft: AddAreaState) => {
      draft.steps[1] = complete
    }), false, 'recordStep2')
  },

  recordStepFinal: () => {
    set(produce((draft: AddAreaState) => {
      draft.steps[2] = true
    }), false, 'recordStepFinal')
  },

  resetStepFinal: () => {
    set(produce((draft: AddAreaState) => {
      draft.steps[2] = false
    }), false, 'resetStepFinal')
  },

  resetAll: () => {
    set(INITIAL_AREA_STATE, false, 'resetAll')
  }
}), AREA_OPTIONS))

// Legacy exports for backward compatibility
export const useWizardStore = (): { addCountryStore: typeof useAddCountryStore, addAreaStore: typeof useAddAreaStore } => ({
  addCountryStore: useAddCountryStore,
  addAreaStore: useAddAreaStore
})

export const wizardStore = {
  addCountryStore: useAddCountryStore.getState,
  addAreaStore: useAddAreaStore.getState
}

export const wizardActions = {
  addCountryStore: useAddCountryStore.getState,
  addAreaStore: useAddAreaStore.getState
}
