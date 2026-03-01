import { defineStore } from 'pinia'
import { api } from 'boot/axios'

export const useAuthStore = defineStore('auth', {
    state: () => ({
        user: JSON.parse(localStorage.getItem('user')) || null,
        token: localStorage.getItem('token') || null,
        loading: false
    }),

    getters: {
        isAuthenticated: (state) => !!state.user && !!state.token
    },

    actions: {
        async login(email, password) {
            this.loading = true
            try {
                const response = await api.post('/auth/login', { email, password })
                const { data } = response

                this.user = data.user
                this.token = data.token

                localStorage.setItem('token', data.token)
                localStorage.setItem('user', JSON.stringify(data.user))

                return data
            } finally {
                this.loading = false
            }
        },

        logout() {
            this.user = null
            this.token = null
            localStorage.removeItem('token')
            localStorage.removeItem('user')
        },

        init() {
            const token = localStorage.getItem('token')
            const user = localStorage.getItem('user')
            if (token && user) {
                this.token = token
                this.user = JSON.parse(user)
            }
        }
    }
})
