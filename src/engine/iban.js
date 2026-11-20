/* =============================================================================
   src/engine/iban.js — trouver les IBAN dans un texte, en entier
   -----------------------------------------------------------------------------
   POURQUOI CE MODULE

   Le motif d'origine couvrait 24 caractères au plus. Un IBAN français en
   compte 27 : ses trois derniers chiffres restaient lisibles. Un IBAN
   néerlandais (18 caractères) n'était pas reconnu du tout. Défaut constaté le
   2026-11-14 sur un aperçu.

   Allonger le motif ne suffit pas : un IBAN n'a pas de fin visible, et un
   motif plus long déborde sur les mots qui suivent. La longueur exacte dépend
   du pays, et se lit dans les deux premières lettres.

   DEUX PASSES

   1. L'IBAN exact : le pays donne la longueur, la clé de contrôle (modulo 97)
      confirme. Le noir s'arrête au dernier caractère de l'IBAN, pas avant, pas
      après.
   2. Le repli : ce qui a la forme d'un IBAN sans en être un valide — une
      faute de frappe, un chiffre oublié, un pays absent de la table. On le
      noircit quand même : mieux vaut couvrir un IBAN mal recopié que le
      laisser lisible. Le repli n'avance que par groupes contenant un chiffre,
      pour ne pas avaler le mot qui suit, et demande au moins seize
      caractères : un numéro de TVA (FR + 11 chiffres) n'est pas un IBAN.

   Limite connue : un IBAN écrit en minuscules ET coupé par des espaces n'est
   pas reconnu.
============================================================================= */

/* Longueur d'un IBAN par pays (registre SWIFT des IBAN). Une longueur fausse
   dans cette table ne laisse rien passer : la clé de contrôle échoue et le
   repli prend le relais. */
export const LONGUEURS_IBAN = Object.freeze({
  AD: 24, AE: 23, AL: 28, AT: 20, AZ: 28, BA: 20, BE: 16, BG: 22, BH: 22, BR: 29, BY: 28,
  CH: 21, CR: 22, CY: 28, CZ: 24, DE: 22, DK: 18, DO: 28, EE: 20, EG: 29, ES: 24, FI: 18,
  FO: 18, FR: 27, GB: 22, GE: 22, GI: 23, GL: 18, GR: 27, GT: 28, HR: 21, HU: 28, IE: 22,
  IL: 23, IQ: 23, IS: 26, IT: 27, JO: 30, KW: 30, KZ: 20, LB: 28, LC: 32, LI: 21, LT: 20,
  LU: 20, LV: 21, MC: 27, MD: 24, ME: 22, MK: 19, MR: 27, MT: 31, MU: 30, NL: 18, NO: 15,
  PK: 24, PL: 28, PS: 29, PT: 25, QA: 29, RO: 24, RS: 22, SA: 24, SC: 31, SE: 24, SI: 19,
  SK: 24, SM: 27, ST: 25, SV: 28, TL: 23, TN: 24, TR: 26, UA: 29, VA: 22, VG: 24, XK: 20,
})

/**
 * Vrai si cette suite, sans séparateur, est un IBAN : pays connu, longueur du
 * pays, clé de contrôle juste.
 * @param {string} compact IBAN sans espace ni tiret
 */
export function ibanValide(compact) {
  if (typeof compact !== 'string') return false
  const s = compact.toUpperCase()
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(s)) return false
  if (LONGUEURS_IBAN[s.slice(0, 2)] !== s.length) return false
  const remanie = s.slice(4) + s.slice(0, 4)
  let reste = 0
  for (const c of remanie) {
    const v = c >= 'A' ? c.charCodeAt(0) - 55 : c.charCodeAt(0) - 48
    reste = (v > 9 ? reste * 100 + v : reste * 10 + v) % 97
  }
  return reste === 1
}

const SEPARATEUR = '[ \\u00A0-]?'
const DEBUT = new RegExp(`[A-Z]{2}\\d{2}(?=${SEPARATEUR}[A-Z0-9])`, 'g')
const COMPACT_MINUSCULES = /(?<![A-Za-z0-9])[a-z]{2}\d{2}[a-z0-9]{11,30}(?![A-Za-z0-9])/g
const FORME = new RegExp(
  `[A-Z]{2}\\d{2}(?:${SEPARATEUR}(?=[A-Z0-9]{0,3}\\d)[A-Z0-9]{4}){3,7}(?:${SEPARATEUR}(?=[A-Z0-9]{0,2}\\d)[A-Z0-9]{1,3})?(?![A-Za-z0-9])`, 'g')

const alphanumerique = (c) => (c >= '0' && c <= '9') || (c >= 'A' && c <= 'Z')
const separateur = (c) => c === ' ' || c === ' ' || c === '-'

/* À partir de « debut », lit exactement « longueur » caractères d'IBAN, un
   séparateur au plus entre deux. Rend la position de fin, ou -1. */
function lireExact(texte, debut, longueur) {
  let i = debut
  let lus = 0
  let compact = ''
  while (i < texte.length && lus < longueur) {
    const c = texte[i]
    if (alphanumerique(c)) { compact += c; lus++; i++; continue }
    if (separateur(c) && lus > 0 && i + 1 < texte.length && alphanumerique(texte[i + 1])) { i++; continue }
    break
  }
  if (lus !== longueur || !ibanValide(compact)) return -1
  // L'IBAN doit finir là : s'il est suivi, collé, d'une lettre ou d'un
  // chiffre, ce n'est pas lui.
  if (i < texte.length && /[A-Za-z0-9]/.test(texte[i])) return -1
  return i
}

/**
 * Les IBAN d'un texte, chacun avec sa position et sa longueur dans ce texte.
 * @param {string} texte
 * @returns {Array<{ index: number, length: number }>} Sans chevauchement, dans l'ordre
 */
export function trouverIban(texte) {
  if (typeof texte !== 'string') throw new TypeError('Texte attendu.')
  if (texte === '') return []
  const trouves = []

  // 1. IBAN exacts, en majuscules, avec ou sans séparateurs.
  DEBUT.lastIndex = 0
  let m
  while ((m = DEBUT.exec(texte)) !== null) {
    const precede = m.index > 0 ? texte[m.index - 1] : ''
    const longueur = LONGUEURS_IBAN[m[0].slice(0, 2)]
    const fin = longueur && !/[A-Za-z0-9]/.test(precede) ? lireExact(texte, m.index, longueur) : -1
    if (fin > 0) {
      trouves.push({ index: m.index, length: fin - m.index })
      DEBUT.lastIndex = fin
    } else {
      DEBUT.lastIndex = m.index + 1
    }
  }

  // 1 bis. IBAN exacts écrits d'un bloc en minuscules.
  COMPACT_MINUSCULES.lastIndex = 0
  while ((m = COMPACT_MINUSCULES.exec(texte)) !== null) {
    if (ibanValide(m[0])) trouves.push({ index: m.index, length: m[0].length })
  }

  // 2. Repli : la forme d'un IBAN, là où rien d'exact n'a été trouvé.
  FORME.lastIndex = 0
  while ((m = FORME.exec(texte)) !== null) {
    const debut = m.index
    const fin = m.index + m[0].length
    if (debut > 0 && /[A-Za-z0-9]/.test(texte[debut - 1])) continue
    if (trouves.some((t) => debut < t.index + t.length && fin > t.index)) continue
    trouves.push({ index: debut, length: m[0].length })
  }

  return trouves.sort((a, b) => a.index - b.index)
}
