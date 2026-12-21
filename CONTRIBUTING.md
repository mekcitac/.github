<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/guidelines/contributing-banner-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="./assets/guidelines/contributing-banner-light.png">
    <img alt="Mek - Doprinos projektu / How to contribute" src="./assets/guidelines/contributing-banner-light.png" width="100%">
  </picture>
</div>

# Doprinos projektu Mek

> **Privatnost:** Nikada ne objavljuj stvarne JMBG-ove, brojeve dokumenata, PIN-ove, sertifikate, fotografije ili skenove dokumenata, logove iz kojih nisu uklonjeni osetljivi podaci ili snimke ekrana portala sa pravim imenima. Ovo važi za prijave, pull request-ove, testove i priloge.

## Prijave i predlozi

- **Greške:** Najpre potraži postojeću prijavu u odgovarajućem repozitorijumu. Navedi korake za ponavljanje greške, očekivano i stvarno ponašanje, kao i verziju ili okruženje ako su bitni.
- **Funkcije:** Opiši problem koji želiš da rešiš i daj kratak primer upotrebe.
- **Dokumentacija i prevodi:** Navedi stranicu, odeljak i jezik. Ažuriraj srpsku i englesku verziju kada postoje. Jezici projekta su srpski na latinici (`sr-Latn`), srpski na ćirilici (`sr-Cyrl`), engleski (`en`) i ruski (`ru`).
- **Bezbednost:** Propuste prijavi privatno prema [bezbednosnoj politici](SECURITY.md). Za pitanja piši na kontakt@mekcitac.rs.

U primerima i testovima koristi samo izmišljene podatke. Ako su potrebni ime i adresa, koristi Jovanu Jovanović (Karađorđeva 22, Novi Sad) ili Marka Markovića (Kisačka 36, Novi Sad).

## Tok rada

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/guidelines/contributing-flow-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="./assets/guidelines/contributing-flow-light.png">
  <img alt="Tok doprinosa: 1. Za greške najpre potraži postojeću prijavu, za predloge opiši problem, koristi samo izmišljene podatke, 2. Potpisan konvencionalan commit (feat:, fix:, docs:, chore:, refactor:), 3. Do v1 održavaoci pregledaju izmene, pa ih commituju direktno na main, od v1 spoljni saradnici šalju pull request, uz poštovanje kodeksa ponašanja / Contribution workflow: 1. Check for an existing issue first for bugs, describe the problem for features, use fictional data only, 2. Signed conventional commit, 3. Until v1 maintainers review changes and then commit them directly to main, from v1 outside contributors submit pull requests, following the Code of Conduct" src="./assets/guidelines/contributing-flow-light.png" width="100%">
</picture>

Do verzije v1 repozitorijumi aplikacije su privatni. Održavaoci pregledaju izmene pre nego što ih upišu direktno na `main`. Od verzije v1 spoljni saradnici šalju izmene kroz pull request.

Potpiši svaki commit i koristi prefiks `feat:`, `fix:`, `docs:`, `chore:` ili `refactor:`. U kodu piši samo dokumentacione komentare uz funkcije. Poštuj [kodeks ponašanja](CODE_OF_CONDUCT.md).

Mek je besplatan softver koji održava jedan volonter. Objavljen je pod licencom GLWT, bez garancije.

---

# Contributing to Mek

> **Privacy:** Never post real JMBGs, document numbers, PINs, certificates, photos or scans of documents, unredacted logs, or portal screenshots with real names. This applies to issues, pull requests, tests, and attachments.

## Reports and proposals

- **Bugs:** Check for an existing issue in the relevant repository first. Give reproduction steps, expected and actual behavior, and the version or environment when relevant.
- **Features:** Describe the problem you want to solve and give a short example of how you would use the feature.
- **Docs and translations:** Identify the page, section, and language. Update both Serbian and English versions where they exist. Project locales are Serbian Latin (`sr-Latn`), Serbian Cyrillic (`sr-Cyrl`), English (`en`), and Russian (`ru`).
- **Security:** Report vulnerabilities privately as described in the [security policy](SECURITY.md). Send questions to kontakt@mekcitac.rs.

Use fictional data in examples and tests. When you need a name and address, use Jovana Jovanović (Karađorđeva 22, Novi Sad) or Marko Marković (Kisačka 36, Novi Sad).

## Workflow

Until v1, the app repositories are private. Maintainers review changes before committing directly to `main`. Starting with v1, outside contributors submit changes through pull requests.

Sign every commit and use a Conventional Commit prefix (`feat:`, `fix:`, `docs:`, `chore:`, or `refactor:`). In code, use function doc comments only. Follow the [code of conduct](CODE_OF_CONDUCT.md).

Mek is free software maintained by an individual volunteer and released under the GLWT license without warranty.
