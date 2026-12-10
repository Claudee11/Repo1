import { Box3, Group, Mesh } from 'three'
import { describe, expect, it } from 'vitest'
import { createCharacterModel } from './model.ts'

describe('procedural Spider-Man suit model', () => {
  it('builds a complete full-body figure with the requested signature details', () => {
    const model = createCharacterModel()
    const meshes: Mesh[] = []
    model.traverse((object) => {
      if ((object as Mesh).isMesh) meshes.push(object as Mesh)
    })

    const names = new Set(meshes.map((mesh) => mesh.name))
    const bounds = new Box3().setFromObject(model)

    expect(model).toBeInstanceOf(Group)
    expect(meshes.length).toBeGreaterThan(100)
    expect(names.has('red-torso')).toBe(true)
    expect(names.has('blue-thigh-1')).toBe(true)
    expect(names.has('red-mask-head')).toBe(true)
    expect(names.has('eye-lens-1')).toBe(true)
    expect(names.has('spider-emblem-body')).toBe(true)
    expect(bounds.min.y).toBeGreaterThanOrEqual(0)
    expect(bounds.max.y).toBeGreaterThan(4.4)
    expect(bounds.max.x).toBeGreaterThan(2)
    expect(bounds.min.x).toBeLessThan(-2)
  })
})
