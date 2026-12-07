import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

import type { MediaType, MediaWithTags } from '../../js/types'

interface UserMediaState {
  uid: string | null
  imageList: MediaType[]
  initialized: boolean
  photoUploadErrorMessage: string | null
  photoList: MediaWithTags[]
}

interface UserMediaStore extends UserMediaState {
  setPhotoUploadErrorMessage: (errorMessage: string | null) => Promise<void>
  setPhotoList: (photoList: MediaWithTags[] | []) => Promise<void>
}

const INITIAL_STATE: UserMediaState = {
  uid: null,
  imageList: [],
  initialized: false,
  photoUploadErrorMessage: null,
  photoList: []
}

const OPTIONS = {
  name: 'userMedia',
  enabled: process?.env?.NEXT_PUBLIC_DEVTOOLS_ENABLED === 'true'
}

export const useUserMediaStore = create<UserMediaStore>()(devtools((set, get) => ({
  ...INITIAL_STATE,

  /**
   *
   * @param errorMessage
   * @returns
   */
  setPhotoUploadErrorMessage: async (errorMessage: string | null) => {
    set({ photoUploadErrorMessage: errorMessage }, false, 'setPhotoUploadErrorMessage')
  },

  /**
   *
   * @param photoList
   * @returns
   */
  setPhotoList: async (photoList: MediaWithTags[] | []) => {
    set({ photoList }, false, 'setPhotoList')
  }
}), OPTIONS))

/**
 * TODO: put this behind a protected API
 * Call NextJS backend webhook to regenerate user profile page.
 * See https://nextjs.org/docs/basic-features/data-fetching/incremental-static-regeneration
 * The token is URL encoded value of .env PAGE_REVALIDATE_TOKEN
 * @param uid user id
 */
export const revalidateUserHomePage = async (uid: string | null): Promise<any> => {
  if (uid == null) return
  try {
    await fetch(`/api/revalidate?&u=${uid}`)
  } catch {}
}
