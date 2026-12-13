import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { buildSeed } from '../services/mockData'
import * as store from '../services/store'

const STORAGE_KEY = 'uniserve.data.v1'
const DataContext = createContext(null)

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (saved && saved.users && saved.complaints) return saved
  } catch {
    // ignore broken or missing saved data
  }
  return buildSeed()
}

// One shared in-memory store for every role, saved in the browser so a refresh keeps the demo.
// Replaced by calls to the NestJS API in Sprint 3.
export function DataProvider({ children }) {
  const [state, setState] = useState(load)
  const ref = useRef(state)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // storage full or blocked: the app still works for this session
    }
  }, [state])

  const run = useCallback((fn, input) => {
    const [next, result] = fn(ref.current, input)
    ref.current = next
    setState(next)
    return result
  }, [])

  const value = useMemo(() => {
    const act = (fn) => (input) => run(fn, input)
    return {
      ...state,
      // lookups
      userName: (id) => (id ? state.users.find((u) => u.id === id)?.name || 'Unknown user' : 'System (AI routing)'),
      deptName: (id) => state.departments.find((d) => d.id === id)?.name || 'Awaiting admin review',
      facilityName: (id) => state.facilities.find((f) => f.id === id)?.name || 'Unknown facility',
      announcementsFor: (user) => store.visibleAnnouncements(state, user),
      // actions
      findUser: (email, password) => store.findUser(ref.current, email, password),
      registerUser: act(store.registerUser),
      updateProfile: act(store.updateProfile),
      changePassword: act(store.changePassword),
      updateUser: act(store.updateUser),
      submitComplaint: act(store.submitComplaint),
      changeStatus: act(store.changeStatus),
      acceptComplaint: act(store.acceptComplaint),
      setPriority: act(store.setPriority),
      assignDepartment: act(store.assignDepartment),
      addComment: act(store.addComment),
      createBooking: act(store.createBooking),
      decideBooking: act(store.decideBooking),
      cancelBooking: act(store.cancelBooking),
      createMaintenance: act(store.createMaintenance),
      updateMaintenance: act(store.updateMaintenance),
      createAnnouncement: act(store.createAnnouncement),
      deleteAnnouncement: act(store.deleteAnnouncement),
      markRead: act(store.markRead),
      markAllRead: act(store.markAllRead),
      addFacility: act(store.addFacility),
      toggleFacility: act(store.toggleFacility),
      resetData: () => run(() => [buildSeed(), { ok: true }]),
    }
  }, [state, run])

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useData() {
  return useContext(DataContext)
}
