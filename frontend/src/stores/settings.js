import { defineStore } from 'pinia'
import { api } from 'boot/axios'
import { setCssVar } from 'quasar'

export const useSettingsStore = defineStore('settings', {
    state: () => ({
        hotelName: 'Casa Alma',
        themeColor: '#db6e37',
        settingsData: null,
        loading: false
    }),
    actions: {
        async fetchSettings() {
            this.loading = true
            try {
                const { data } = await api.get('/settings')
                this.settingsData = data
                if (data.hotel_name) this.hotelName = data.hotel_name
                if (data.theme_color) {
                    this.themeColor = data.theme_color
                    setCssVar('primary', data.theme_color)
                }
            } catch (err) {
                console.error('Failed to load settings', err)
            } finally {
                this.loading = false
            }
        },
        async saveSettings(newData) {
            try {
                const { data } = await api.put('/settings', newData)
                this.settingsData = data
                if (data.hotel_name) this.hotelName = data.hotel_name
                if (data.theme_color) {
                    this.themeColor = data.theme_color
                    setCssVar('primary', data.theme_color)
                }
                return true
            } catch (err) {
                console.error('Failed to save settings', err)
                throw err
            }
        }
    }
})
