import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: '/CortezFamily-cfamilytv/',
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              debugName: 'Firebase packages',
              name: (id) => {
                const scopedPackage = id.match(/node_modules[\\/]@firebase[\\/]([^\\/]+)/)
                if (scopedPackage) return `firebase-${scopedPackage[1]}`
                const firebasePackage = id.match(/node_modules[\\/]firebase[\\/]([^\\/]+)/)
                return firebasePackage ? `firebase-${firebasePackage[1]}` : 'firebase-core'
              },
              test: /node_modules[\\/](@firebase|firebase)[\\/]/,
              minSize: 10 * 1024,
              priority: 10,
            },
          ],
        },
      },
    },
  },
})
