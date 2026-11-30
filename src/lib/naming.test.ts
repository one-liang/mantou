import { describe, expect, it } from 'vitest'
import { guessSeriesTitle, inferSeriesTitle, isImageName, isJunkPath, naturalSortBy, seriesKey, volumeNumber } from './naming'

describe('naturalSortBy', () => {
  it('依數字大小排序，不是字典順序', () => {
    const names = ['page10.jpg', 'page2.jpg', 'page1.jpg', 'page11.jpg']
    expect(naturalSortBy(names, (n) => n)).toEqual(['page1.jpg', 'page2.jpg', 'page10.jpg', 'page11.jpg'])
  })

  it('全形數字和半形數字一起排', () => {
    const names = ['第１０卷', '第2卷', '第１卷']
    expect(naturalSortBy(names, (n) => n)).toEqual(['第１卷', '第2卷', '第１０卷'])
  })
})

describe('guessSeriesTitle', () => {
  it.each([
    ['進擊的巨人 第01卷.zip', '進擊的巨人'],
    ['進擊的巨人 第 3 話', '進擊的巨人'],
    ['[漢化組] 葬送的芙莉蓮 Vol.02.cbz', '葬送的芙莉蓮'],
    ['One Piece v105', 'One Piece'],
    ['海賊王 105', '海賊王'],
    ['Chainsaw Man - Chapter 12', 'Chainsaw Man'],
    ['第01卷', '第01卷'],
  ])('%s → %s', (input, expected) => {
    expect(guessSeriesTitle(input)).toBe(expected)
  })
})

describe('inferSeriesTitle', () => {
  it.each([
    ['第01卷', null],
    ['v03', null],
    ['001', null],
    ['Vol.2.cbz', null],
    ['海賊王 105', '海賊王'],
  ])('%s → %s', (input, expected) => {
    expect(inferSeriesTitle(input)).toBe(expected)
  })
})

describe('volumeNumber', () => {
  it.each([
    ['進擊的巨人 第01卷', '1'],
    ['Vol.12', '12'],
    ['海賊王 105', '105'],
    ['番外篇', null],
  ])('%s → %s', (input, expected) => {
    expect(volumeNumber(input)).toBe(expected)
  })
})

describe('seriesKey', () => {
  it('忽略大小寫、全半形與空白', () => {
    expect(seriesKey('ＯＮＥ  piece')).toBe(seriesKey('One Piece'))
  })
})

describe('檔案過濾', () => {
  it('認得圖片、排除系統雜檔', () => {
    expect(isImageName('a/001.JPG')).toBe(true)
    expect(isImageName('a/note.txt')).toBe(false)
    expect(isJunkPath('__MACOSX/a/._001.jpg')).toBe(true)
    expect(isImageName('a/._001.jpg')).toBe(false)
  })
})
