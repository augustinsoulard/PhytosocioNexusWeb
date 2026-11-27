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
    // Same shape as contentIndex.json (slug, filePath, title, links, tags,
    // content) because the explorer and graph components also read this index
    // via the global `fetchData`. Only `content` is truncated to keep the
    // payload (download + parse + FlexSearch build) small.
    const index: Record<
      string,
      {
        slug: FullSlug
        filePath: string
        title: string
        links: string[]
        tags: string[]
        content: string
      }
    > = {}
    for (const [, file] of content) {
      const data = file.data ?? {}
      if (data.unlisted === true) continue
      const slug = data.slug as FullSlug | undefined
      if (!slug) continue
      const text = typeof data.text === "string" ? data.text : ""
      const frontmatter = (data.frontmatter ?? {}) as { title?: string; tags?: string[] }
      index[slug] = {
        slug,
        filePath: (data.relativePath as string) ?? "",
        title: frontmatter.title ?? "",
        links: Array.isArray(data.links) ? (data.links as string[]) : [],
        tags: Array.isArray(frontmatter.tags) ? frontmatter.tags : [],
        content: text.slice(0, MAX_INDEXED_CONTENT_LENGTH),
      }
    }
    const dest = joinSegments(argv.output, "static", "siteIndex.json") as FilePath
    await fs.promises.mkdir(path.dirname(dest), { recursive: true })
    await fs.promises.writeFile(dest, JSON.stringify(index))
    yield dest
  },
  async *partialEmit() {},
})
