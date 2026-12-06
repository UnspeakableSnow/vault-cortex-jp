import { describe, it, expect } from "vitest"
import {
  containsCjk,
  ftsSnippetToDisplayText,
  isHiraganaWord,
  separateCjkWords,
  toFtsIndexText,
} from "../cjk-words.js"

describe("separateCjkWords", () => {
  it("separates the words of a kanji and kana run and marks the run's edges", () => {
    expect(separateCjkWords({ text: "東京都庁と京都府庁", separator: "|" })).toBe(
      "|東京|都庁|と|京都|府庁|",
    )
  })

  it("keeps an ID inside Japanese text whole and separates it from the words around it", () => {
    expect(separateCjkWords({ text: "チケットISSUE-1234の件", separator: "|" })).toBe(
      "|チケット|ISSUE-1234|の|件|",
    )
  })

  it("leaves text without CJK characters unchanged", () => {
    const englishText = "Meeting notes about vault-cortex, ISSUE-1234 and café"

    expect(separateCjkWords({ text: englishText, separator: "|" })).toBe(englishText)
  })
})

describe("toFtsIndexText", () => {
  it("separates CJK words with zero width spaces", () => {
    // Built from the code point, because the character is invisible in source
    const zeroWidthSpace = String.fromCodePoint(0x200b)

    expect(toFtsIndexText("湯豆腐の店は予約必須。")).toBe(
      ["", "湯豆腐", "の", "店", "は", "予約", "必須", "。"].join(zeroWidthSpace),
    )
  })
})

describe("ftsSnippetToDisplayText", () => {
  it("restores the original text from indexed text", () => {
    const originalText = "11月に紅葉を見た。嵐山は ISSUE-1234 の件で混んでいた。"

    expect(ftsSnippetToDisplayText(toFtsIndexText(originalText))).toBe(originalText)
  })
})

describe("containsCjk", () => {
  it.each([
    { label: "kanji", text: "予約", expected: true },
    { label: "hiragana", text: "ありがとう", expected: true },
    { label: "katakana inside ASCII", text: "SDカード", expected: true },
    { label: "prolonged sound mark alone", text: "ー", expected: true },
    { label: "ASCII and accented Latin", text: "café ISSUE-1234", expected: false },
    { label: "Japanese punctuation alone", text: "、。「」", expected: false },
  ])("$label", ({ text, expected }) => {
    expect(containsCjk(text)).toBe(expected)
  })
})

describe("isHiraganaWord", () => {
  it.each([
    { label: "one-character particle", word: "の", expected: true },
    { label: "two-character particle", word: "ので", expected: true },
    { label: "kanji", word: "店", expected: false },
    { label: "katakana", word: "カード", expected: false },
    { label: "kanji with okurigana", word: "食べ", expected: false },
  ])("$label", ({ word, expected }) => {
    expect(isHiraganaWord(word)).toBe(expected)
  })
})
