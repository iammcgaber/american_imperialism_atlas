import { describe, expect, it } from 'vitest'
import { parseFrontmatter } from '../build/frontmatter'

describe('parseFrontmatter', () => {
  it('splits YAML frontmatter from the body', () => {
    const { data, body } = parseFrontmatter('---\nid: x\ncountries: [IR]\n---\nBody [@src].\n')
    expect(data).toEqual({ id: 'x', countries: ['IR'] })
    expect(body).toBe('Body [@src].')
  })

  it('treats files without frontmatter as body only', () => {
    expect(parseFrontmatter('Just text')).toEqual({ data: {}, body: 'Just text' })
  })
})
