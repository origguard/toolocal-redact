/* Les IBAN sont trouvés en entier — ni un chiffre de moins, ni un mot de plus.
   Les IBAN ci-dessous sont les exemples publics du registre, pas des comptes
   réels de clients. */
import assert from 'node:assert/strict'
import { trouverIban, ibanValide, LONGUEURS_IBAN } from '../src/engine/iban.js'

let n = 0
const cas = (nom, f) => { f(); n++; console.log(`  ✓ ${nom}`) }
const couverts = (texte) => trouverIban(texte).map((t) => texte.slice(t.index, t.index + t.length))
const reste = (texte) => {
  let s = texte
  for (const t of trouverIban(texte).reverse()) s = s.slice(0, t.index) + '█' + s.slice(t.index + t.length)
  return s
}

console.log('\nDétection des IBAN\n')

cas('un texte absent ou non textuel est refusé ; un texte vide ne contient rien', () => {
  for (const v of [null, undefined, 3, ['FR76'], {}]) assert.throws(() => trouverIban(v), TypeError)
  assert.deepEqual(trouverIban(''), [])
  assert.deepEqual(trouverIban('Aucun compte dans cette phrase.'), [])
})
cas('ibanValide : pays, longueur et clé de contrôle', () => {
  for (const v of ['FR7630006000011234567890189', 'NL91ABNA0417164300', 'DE89370400440532013000', 'GB29NWBK60161331926819', 'BE68539007547034', 'NO9386011117947', 'fr7630006000011234567890189']) {
    assert.equal(ibanValide(v), true, v)
  }
  for (const v of ['FR7630006000011234567890188', 'FR763000600001123456789018', 'ZZ7630006000011234567890189', 'FR76 3000 6000 0112 3456 7890 189', '', null, 27, 'FRXX30006000011234567890189']) {
    assert.equal(ibanValide(v), false, String(v))
  }
})
cas('le défaut d’origine : un IBAN français est couvert jusqu’au dernier chiffre', () => {
  assert.deepEqual(couverts('virement : FR76 3000 6000 0112 3456 7890 189.'), ['FR76 3000 6000 0112 3456 7890 189'])
  assert.deepEqual(couverts('IBAN FR7630006000011234567890189 à créditer'), ['FR7630006000011234567890189'])
  assert.equal(reste('Compte FR76 3000 6000 0112 3456 7890 189, merci.'), 'Compte █, merci.')
})
cas('le défaut d’origine : un IBAN néerlandais de 18 caractères est reconnu', () => {
  assert.deepEqual(couverts('Rekening NL91ABNA0417164300 bij de bank'), ['NL91ABNA0417164300'])
  assert.deepEqual(couverts('Rekening NL91 ABNA 0417 1643 00 bij de bank'), ['NL91 ABNA 0417 1643 00'])
})
cas('allemand, britannique, belge, norvégien, espagnol, italien, suisse, luxembourgeois', () => {
  for (const iban of [
    'DE89 3704 0044 0532 0130 00', 'GB29 NWBK 6016 1331 9268 19', 'BE68 5390 0754 7034', 'NO93 8601 1117 947',
    'ES91 2100 0418 4502 0005 1332', 'IT60 X054 2811 1010 0000 0123 456', 'CH93 0076 2011 6238 5295 7', 'LU28 0019 4006 4475 0000',
  ]) {
    assert.deepEqual(couverts('Compte : ' + iban + ' — merci'), [iban], iban)
    const compact = iban.replace(/ /g, '')
    assert.deepEqual(couverts('Compte : ' + compact + '.'), [compact], compact)
  }
})
cas('séparateurs : espace, espace insécable, tiret', () => {
  assert.deepEqual(couverts('FR76 3000 6000 0112 3456 7890 189'), ['FR76 3000 6000 0112 3456 7890 189'])
  assert.deepEqual(couverts('FR76-3000-6000-0112-3456-7890-189'), ['FR76-3000-6000-0112-3456-7890-189'])
})
cas('le noir ne déborde pas sur ce qui suit', () => {
  assert.equal(reste('FR76 3000 6000 0112 3456 7890 189 TVA FR12345678901'), '█ TVA FR12345678901')
  assert.equal(reste('NL91ABNA0417164300 BIC ABNANL2A'), '█ BIC ABNANL2A')
  assert.equal(reste('DE89 3704 0044 0532 0130 00 REF 2026 114'), '█ REF 2026 114')
  assert.equal(reste('FR76 3000 6000 0112 3456 7890 189 est le compte du client'), '█ est le compte du client')
})
cas('deux IBAN dans la même phrase, chacun en entier', () => {
  assert.deepEqual(couverts('De FR7630006000011234567890189 vers NL91ABNA0417164300.'), ['FR7630006000011234567890189', 'NL91ABNA0417164300'])
})
cas('repli : un IBAN mal recopié ou tronqué est tout de même couvert', () => {
  // clé fausse
  assert.deepEqual(couverts('IBAN FR76 3000 6000 0112 3456 7890 188 erroné'), ['FR76 3000 6000 0112 3456 7890 188'])
  // trop court pour la France
  assert.deepEqual(couverts('IBAN Bancaire: FR76 3000 1234 5678 9000 123'), ['FR76 3000 1234 5678 9000 123'])
  // pays absent de la table
  assert.deepEqual(couverts('Compte ZZ12 3456 7890 1234 5678 fin'), ['ZZ12 3456 7890 1234 5678'])
})
cas('repli : il n’avale pas le mot en capitales qui suit', () => {
  assert.equal(reste('FR76 3000 1234 5678 9000 123 TVA INTRACOM'), '█ TVA INTRACOM')
  assert.equal(reste('FR76 3000 1234 5678 9000 TOTAL 1200'), '█ TOTAL 1200')
})
cas('un IBAN d’un bloc en minuscules est reconnu s’il est exact', () => {
  assert.deepEqual(couverts('compte fr7630006000011234567890189 ok'), ['fr7630006000011234567890189'])
  assert.deepEqual(couverts('référence ab12cdefghijklmnop ok'), [])
})
cas('ce qui n’est pas un IBAN n’est pas pris', () => {
  for (const t of ['Facture FA26 du 12/08/2026', 'Code postal FR75 008', 'Réf. AB12', 'Version NC35 installée', 'Plaque AB12 CDE', 'TVA FR12345678901']) {
    assert.deepEqual(couverts(t), [], t)
  }
})
cas('un IBAN collé dans une suite plus longue n’est pas découpé au hasard', () => {
  assert.deepEqual(couverts('XFR7630006000011234567890189'), [])
  const pris = couverts('FR76300060000112345678901890000')
  assert.ok(pris.length <= 1)
  if (pris.length) assert.equal(pris[0], 'FR76300060000112345678901890000')
})
cas('les positions rendues ne se chevauchent pas et sont dans l’ordre', () => {
  const texte = 'A FR7630006000011234567890189 B FR76 3000 1234 5678 9000 123 C NL91ABNA0417164300'
  const t = trouverIban(texte)
  assert.equal(t.length, 3)
  for (let i = 1; i < t.length; i++) assert.ok(t[i].index >= t[i - 1].index + t[i - 1].length)
})
cas('la table des pays ne contient que des longueurs possibles', () => {
  for (const [pays, l] of Object.entries(LONGUEURS_IBAN)) {
    assert.match(pays, /^[A-Z]{2}$/)
    assert.ok(Number.isInteger(l) && l >= 15 && l <= 34, pays)
  }
})

console.log(`\n  ${n} contrôles passés.\n`)
