import fs from "fs"
import path from "path"
import { FilePath, FullSlug, joinSegments } from "../../util/path"
import { QuartzEmitterPlugin } from "../types"

// Title-only search index: `content` is kept as an empty string (not omitted)
// because the search plugin reads `item.content` for result card descriptions
// and indexes that field. Empty content means no full-text matches, so the
// client-side search effectively matches titles only, and the JSON payload
// (download + parse + FlexSearch build time) stays small.

export const SearchIndex: QuartzEmitterPlugin = () => ({
  name: "SearchIndex",
  async *emit({ argv }, content) {
    // Same shape as contentIndex.json (slug, filePath, title, links, tags,
    // content) because the explorer and graph components also read this index
    // via the global `fetchData`. `content` is emptied so search matches
    // titles only and the payload stays small.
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
      const frontmatter = (data.frontmatter ?? {}) as { title?: string; tags?: string[] }
      index[slug] = {
        slug,
        filePath: (data.relativePath as string) ?? "",
        title: frontmatter.title ?? "",
        links: Array.isArray(data.links) ? (data.links as string[]) : [],
        tags: Array.isArray(frontmatter.tags) ? frontmatter.tags : [],
        content: "",
      }
    }
    const dest = joinSegments(argv.output, "static", "siteIndex.json") as FilePath
    await fs.promises.mkdir(path.dirname(dest), { recursive: true })
    await fs.promises.writeFile(dest, JSON.stringify(index))
    yield dest
  },
  async *partialEmit() {},
})
