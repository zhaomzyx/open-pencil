import { afterEach, describe, expect, test } from 'bun:test'

import { createEditor, type Editor } from '@open-pencil/core'

let editor: Editor | undefined

afterEach(() => {
  editor?.dispose()
  editor = undefined
})

function setup(): Editor {
  editor = createEditor()
  return editor
}

function pageIds(current: Editor): string[] {
  return current.graph.getPages().map((page) => page.id)
}

function waitForPage(current: Editor, pageId: string): Promise<void> {
  if (current.state.currentPageId === pageId) return Promise.resolve()
  return new Promise((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout>
    const stop = current.onEditorEvent('page:changed', (shown) => {
      if (shown !== pageId) return
      clearTimeout(timer)
      stop()
      resolve()
    })
    timer = setTimeout(() => {
      stop()
      reject(new Error(`Page ${pageId} did not open`))
    }, 1000)
  })
}

describe('page history', () => {
  test('adding a page undoes to the previous page and redo opens it again', async () => {
    const current = setup()
    const first = current.state.currentPageId
    const second = current.addPage('Second')
    await waitForPage(current, second)
    expect(current.state.currentPageId).toBe(second)

    const undoFocus = waitForPage(current, first)
    current.undo.undo()
    await undoFocus
    expect(current.state.currentPageId).toBe(first)
    expect(pageIds(current)).toEqual([first])

    const redoFocus = waitForPage(current, second)
    current.undo.redo()
    await redoFocus
    expect(current.state.currentPageId).toBe(second)
    expect(pageIds(current)).toEqual([first, second])
  })

  test('redo opens an added page even when undo removed it while another page stayed on screen', async () => {
    const current = setup()
    const first = current.state.currentPageId
    const second = current.addPage('Second')
    await waitForPage(current, second)
    await current.switchPage(first)

    current.undo.undo()
    expect(current.state.currentPageId).toBe(first)
    expect(current.graph.getNode(second)).toBeUndefined()

    const redoFocus = waitForPage(current, second)
    current.undo.redo()
    await redoFocus
    expect(current.state.currentPageId).toBe(second)
    expect(current.graph.getNode(second)?.type).toBe('CANVAS')
  })

  test('deleting, undoing and redoing a page restores its layers and follows the old focus', async () => {
    const current = setup()
    const first = current.state.currentPageId
    const second = current.addPage('Second')
    await waitForPage(current, second)
    const third = current.addPage('Third')
    await waitForPage(current, third)
    const content = current.graph.createNode('RECTANGLE', second)
    await current.switchPage(second)

    const deleteFocus = waitForPage(current, third)
    current.deletePage(second)
    await deleteFocus
    expect(current.state.currentPageId).toBe(third)
    expect(current.graph.getNode(second)).toBeUndefined()
    expect(current.graph.getNode(content.id)).toBeUndefined()

    current.undo.undo()
    expect(current.state.currentPageId).toBe(third)
    expect(pageIds(current)).toEqual([first, second, third])
    expect(current.graph.getNode(second)?.type).toBe('CANVAS')
    expect(current.graph.getNode(content.id)?.type).toBe('RECTANGLE')

    await current.switchPage(second)
    const redoFocus = waitForPage(current, third)
    current.undo.redo()
    await redoFocus
    expect(current.state.currentPageId).toBe(third)
    expect(current.graph.getNode(second)).toBeUndefined()
    expect(current.graph.getNode(content.id)).toBeUndefined()
  })

  test('redoing deletion of an unfocused page keeps the page on screen', async () => {
    const current = setup()
    const first = current.state.currentPageId
    const second = current.addPage('Second')
    await waitForPage(current, second)
    const third = current.addPage('Third')
    await waitForPage(current, third)

    current.deletePage(second)
    expect(current.state.currentPageId).toBe(third)

    current.undo.undo()
    expect(current.state.currentPageId).toBe(third)
    expect(current.graph.getNode(second)?.type).toBe('CANVAS')

    await current.switchPage(first)
    current.undo.redo()
    expect(current.state.currentPageId).toBe(first)
    expect(current.graph.getNode(second)).toBeUndefined()
  })

  test('moving a page restores its exact order on undo and redo without changing focus', async () => {
    const current = setup()
    const first = current.state.currentPageId
    const second = current.addPage('Second')
    await waitForPage(current, second)
    const third = current.addPage('Third')
    await waitForPage(current, third)
    await current.switchPage(second)
    const original = pageIds(current)

    current.movePage(third, 0)
    expect(pageIds(current)).toEqual([third, first, second])
    expect(current.state.currentPageId).toBe(second)

    current.undo.undo()
    expect(pageIds(current)).toEqual(original)
    expect(current.state.currentPageId).toBe(second)

    current.undo.redo()
    expect(pageIds(current)).toEqual([third, first, second])
    expect(current.state.currentPageId).toBe(second)
  })

  test('renaming a page undoes and redoes without changing focus', async () => {
    const current = setup()
    const second = current.addPage('Second')
    await waitForPage(current, second)

    current.renamePage(second, 'Renamed')
    expect(current.graph.getNode(second)?.name).toBe('Renamed')

    current.undo.undo()
    expect(current.graph.getNode(second)?.name).toBe('Second')
    expect(current.state.currentPageId).toBe(second)

    current.undo.redo()
    expect(current.graph.getNode(second)?.name).toBe('Renamed')
    expect(current.state.currentPageId).toBe(second)
  })

  test('page history steps hold only plain data', async () => {
    const current = setup()
    const second = current.addPage('Second')
    await waitForPage(current, second)
    const step = current.undo.peekUndo()
    expect(step?.changes.some((change) => change.kind === 'page-view')).toBe(true)
    expect(structuredClone(step)).toEqual(step)
  })
})
