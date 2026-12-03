import { defineConfig, loadEnv } from 'vite'
import { notionMiddleware } from './server/notion.mjs'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'NOTION_')
  const install = server => {
    server.middlewares.use(notionMiddleware({
      token: env.NOTION_TOKEN,
      source: env.NOTION_DATA_SOURCE_ID
    }))
  }
  return {
    plugins: [{ name: 'runnerlink-notion', configureServer: install, configurePreviewServer: install }]
  }
})
