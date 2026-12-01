/**
 * Minimal Code 128B encoder → bar pattern string ("1" = bar, "0" = space).
 * Used by DomainBarcode for SVG rendering (no external barcode lib).
 */

const PATTERNS: string[] = [
  '11011001100', '11001101100', '11001100110', '10010011000', '10010001100',
  '10001001100', '10011001000', '10011000100', '10001100100', '11001001000',
  '11001000100', '11000100100', '10110011100', '10011011100', '10011001110',
  '10111001100', '10011101100', '10011100110', '11001110010', '11001011100',
  '11001001110', '11011100100', '11001110100', '11101101110', '11101001100',
  '11100101100', '11100100110', '11101100100', '11100110100', '11100110010',
  '11011011000', '11011000110', '11000110110', '10100011000', '10001011000',
  '10001000110', '10110001000', '10001101000', '10001100010', '11010001000',
  '11000101000', '11000100010', '10110111000', '10110001110', '10001101110',
  '10111011000', '10111000110', '10001110110', '11101110110', '11010001110',
  '11000101110', '11011101000', '11011100010', '11011101110', '11101011000',
  '11101000110', '11100010110', '11101101000', '11101100010', '11100011010',
  '11101111010', '11001000010', '11110001010', '10100110000', '10100001100',
  '10010110000', '10010000110', '10000101100', '10000100110', '10110010000',
  '10110000100', '10011010000', '10011000010', '10000110100', '10000110010',
  '11000010010', '11001010000', '11110111010', '11000010100', '10001111010',
  '10100111100', '10010111100', '10010011110', '10111100100', '10011110100',
  '10011110010', '11110100100', '11110010100', '11110010010', '11011011110',
  '11011110110', '11110110110', '10101111000', '10100011110', '10001011110',
  '10111101000', '10111100010', '11110101000', '11110100010', '10111011110',
  '10111101110', '11101011110', '11110101110', '11010000100', '11010010000',
  '11010011100', '11000111010',
]

const START_B = 104
const STOP = 106

function codeForChar(ch: string): number {
  const code = ch.charCodeAt(0)
  if (code < 32 || code > 127) return 0 // NUL / space substitute
  return code - 32
}

/** Returns binary bar/space pattern for Code 128B encoding of `value`. */
export function encodeCode128B(value: string): string {
  const text = value || ' '
  const codes: number[] = [START_B]
  let checksum = START_B
  for (let i = 0; i < text.length; i++) {
    const c = codeForChar(text[i]!)
    codes.push(c)
    checksum += c * (i + 1)
  }
  codes.push(checksum % 103)
  let pattern = ''
  for (const c of codes) {
    pattern += PATTERNS[c] || PATTERNS[0]
  }
  pattern += '1100011101011' // STOP
  return pattern
}

/** EAN/UPC left/right digit patterns (A/C sets) for simple retail bars. */
const EAN_LEFT_A = [
  '0001101', '0011001', '0010011', '0111101', '0100011',
  '0110001', '0101111', '0111011', '0110111', '0001011',
]
const EAN_RIGHT = [
  '1110010', '1100110', '1101100', '1000010', '1011100',
  '1001110', '1010000', '1000100', '1001000', '1110100',
]

/** Encode 12/13-digit EAN-13 or 12-digit UPC-A into bar pattern. */
export function encodeEanOrUpc(digits: string): string {
  const d = digits.replace(/\D/g, '')
  const body = d.length === 12 ? `0${d}` : d.slice(0, 13)
  if (body.length < 13) return encodeCode128B(digits)
  let pattern = '101'
  for (let i = 1; i <= 6; i++) {
    pattern += EAN_LEFT_A[Number(body[i])] || EAN_LEFT_A[0]
  }
  pattern += '01010'
  for (let i = 7; i <= 12; i++) {
    pattern += EAN_RIGHT[Number(body[i])] || EAN_RIGHT[0]
  }
  pattern += '101'
  return pattern
}
