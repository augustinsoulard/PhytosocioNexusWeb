import fs from "fs"
import path from "path"
import { FilePath, FullSlug, joinSegments } from "../../util/path"
import { QuartzEmitterPlugin } from "../types"

// Only the beginning of each page's raw text is kept in the search index.
// That is enough for full-text matching and result previews, while keeping
// the JSON payload (download + parse + FlexSearch build time) small.
const MAX_INDEXED_CONTENT_LENGTH = 2000

export const SearchIndex: QuartzEmitterPlugin = () => ({
  name: "SearchIndex",
  async *emit({ argv }, content) {
    const index: Record<string, { title: string; content: string; tags: string[] }> = {}
    for (const [, file] of content) {
      const data = file.data ?? {}
      if (data.unlisted === true) continue
      const slug = data.slug as FullSlug | undefined
      if (!slug) continue
      const text = typeof data.text === "string" ? data.text : ""
      const frontmatter = (data.frontmatter ?? {}) as { title?: string; tags?: string[] }
      index[slug] = {
        title: frontmatter.title ?? "",
        content: text.slice(0, MAX_INDEXED_CONTENT_LENGTH),
        tags: Array.isArray(frontmatter.tags) ? frontmatter.tags : [],
      }
    }
    const dest = joinSegments(argv.output, "static", "searchIndex.json") as FilePath
    await fs.promises.mkdir(path.dirname(dest), { recursive: true })
    await fs.promises.writeFile(dest, JSON.stringify(index))
    yield dest
  },
  async *partialEmit() {},
})
