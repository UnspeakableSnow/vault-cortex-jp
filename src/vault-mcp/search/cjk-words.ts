// ── CJK word separation for FTS5 ────────────────────────────────
//
// FTS5's unicode61 tokenizer ends a word only at a space, punctuation or
// another separator character. Japanese and Chinese text puts none of these
// between words, so without help a whole run of kanji and kana is indexed as
// one token, and a search for one word inside it finds nothing. The index and
// the query sanitizer both split such runs into words with Intl.Segmenter,
// ICU's dictionary-based word breaker, so the two sides agree on the words.

/** Matches a run of Japanese or Chinese letters: Han (kanji, and the 々
 *  iteration mark), hiragana, katakana, and the ー and ｰ prolonged sound marks,
 *  which Unicode assigns to no single script. */
const CJK_RUN_REGEX = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ーｰ]+/gu

/** Matches text that contains at least one CJK_RUN_REGEX character. */
const CJK_CHARACTER_REGEX = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ーｰ]/u

/** Matches a word made only of hiragana, the script of Japanese particles and
 *  inflection endings (は, の, ので, ない). */
const HIRAGANA_WORD_REGEX = /^[\p{Script=Hiragana}ーｰ]+$/u

/** The character the index puts between words: U+200B ZERO WIDTH SPACE.
 *  - unicode61 splits at it, because its Unicode category (Cf) is neither a
 *    letter nor a number.
 *  - A snippet that FTS5 cuts from the indexed text carries it, and it
 *    renders as nothing even where a reader does not remove it. */
const INDEX_WORD_SEPARATOR = String.fromCodePoint(0x200b)

/** "ja" selects ICU's Chinese-Japanese dictionary, which also covers Chinese
 *  text written in Han characters. */
const cjkWordSegmenter = new Intl.Segmenter("ja", { granularity: "word" })

/** Puts `separator` around every CJK run in `text` and between the words of
 *  each run. Text outside the runs is unchanged, so English words, numbers
 *  and IDs tokenize exactly as before. */
export const separateCjkWords = (params: { text: string; separator: string }): string =>
  params.text.replace(CJK_RUN_REGEX, (cjkRun) => {
    const words = Array.from(cjkWordSegmenter.segment(cjkRun), (segment) => segment.segment)
    return params.separator + words.join(params.separator) + params.separator
  })

/** The text an FTS5 column stores for `text`, with its CJK words separated. */
export const toFtsIndexText = (text: string): string =>
  separateCjkWords({ text, separator: INDEX_WORD_SEPARATOR })

/** Removes the separators toFtsIndexText added from a snippet FTS5 cut from
 *  an indexed column, so the snippet reads as the original text. */
export const ftsSnippetToDisplayText = (snippet: string): string =>
  snippet.replaceAll(INDEX_WORD_SEPARATOR, "")

export const containsCjk = (text: string): boolean => CJK_CHARACTER_REGEX.test(text)

export const isHiraganaWord = (word: string): boolean => HIRAGANA_WORD_REGEX.test(word)
