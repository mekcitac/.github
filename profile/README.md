<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/banner-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="./assets/banner-light.png">
    <img alt="Mek: Čitač srpskih dokumenata sa čipom za Mac." src="./assets/banner-light.png" width="100%">
  </picture>

  <br><br>

  **Mek je u razvoju.** Pravimo čitač srpskih dokumenata sa čipom za Mac. Za v1 su planirani čitanje i štampa dokumenata, prijava na portale, lokalno potpisivanje i promena PIN-a na Mac-u.

  **Mek is in development.** We're building a reader for Serbian chip documents on macOS. Version 1 is planned to support reading and printing documents, signing in to portals, local signing, and PIN changes.
</div>

---

<table>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="./assets/feature-portals-dark.png">
        <source media="(prefers-color-scheme: light)" srcset="./assets/feature-portals-light.png">
        <img alt="Prijava na portale kroz CryptoTokenKit" src="./assets/feature-portals-light.png" width="100%">
      </picture>
      <br><br>
      <strong>Prijava na portale* (planirano za v1)</strong><br>
      Prijava na eID.gov.rs i druge podržane portale* u Safari-ju, Chrome-u i drugim Chromium pregledačima i Firefox-u kroz macOS CryptoTokenKit.
      <br><br>
      <strong>Portal sign-in (planned for v1)</strong><br>
      Sign in to eID.gov.rs and other supported portals* in Safari, Chrome and other Chromium browsers, and Firefox using macOS CryptoTokenKit.
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="./assets/feature-documents-dark.png">
        <source media="(prefers-color-scheme: light)" srcset="./assets/feature-documents-light.png">
        <img alt="Podržani srpski čip dokumenti" src="./assets/feature-documents-light.png" width="100%">
      </picture>
      <br><br>
      <strong>Čitanje i štampa dokumenata (planirano za v1)</strong><br>
      Lična karta (Gemalto 2014-2022, SmartCafe 2023+ i stariji Apollo), dozvola za boravak i saobraćajna dozvola, uz izvoz i štampu u zvaničnom rasporedu.
      <br><br>
      <strong>Reading and printing documents (planned for v1)</strong><br>
      Read Serbian ID cards (Gemalto 2014-2022, SmartCafe 2023+, and older Apollo), residence permits, and vehicle registration documents. Export and print them in their official layouts.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="./assets/feature-signing-dark.png">
        <source media="(prefers-color-scheme: light)" srcset="./assets/feature-signing-light.png">
        <img alt="Potpisivanje dokumenata i promena PIN-a" src="./assets/feature-signing-light.png" width="100%">
      </picture>
      <br><br>
      <strong>Potpisivanje i PIN (planirano za v1)</strong><br>
      XAdES, CAdES i PAdES potpisivanje (sa opcijom vidljivog potpisa na PDF-u) i promena PIN-a bez prelaska na Windows.
      <br><br>
      <strong>Signing and PIN changes (planned for v1)</strong><br>
      Sign with XAdES, CAdES, or PAdES, optionally showing the signature on the PDF, and change your PIN on macOS.
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="./assets/feature-privacy-dark.png">
        <source media="(prefers-color-scheme: light)" srcset="./assets/feature-privacy-light.png">
        <img alt="Lokalna obrada bez telemetrije" src="./assets/feature-privacy-light.png" width="100%">
      </picture>
      <br><br>
      <strong>Privatnost i lokalno jezgro</strong><br>
      Rust jezgro i SwiftUI aplikacija bez analitike i telemetrije. Podaci sa čipa obrađuju se lokalno. PIN ostaje na Mac-u, a privatni ključ na čipu. Pri prijavi ili potpisivanju portal ili servis za potpisivanje prima sertifikat. OCSP, CRL i TSA servisi mogu dobiti identifikator sertifikata ili digitalni otisak dokumenta i tehničke podatke o vezi.
      <br><br>
      <strong>Privacy and local processing</strong><br>
      A Rust core and a SwiftUI app with no analytics or telemetry. Chip data is processed locally. The PIN stays on the Mac and the private key stays on the chip. When you sign in or sign a document, the portal or signing service receives the certificate. OCSP, CRL, and TSA services may receive a certificate identifier or document hash and connection metadata.
    </td>
  </tr>
</table>

<sub>* Portali koji prihvataju prijavu ličnom kartom sa čipom preko eID.gov.rs ili kvalifikovanog elektronskog sertifikata u pregledaču. Neki portali traže poseban program za potpisivanje.
<br>
* Portals that accept a chip ID card through eID.gov.rs or a qualified electronic certificate in the browser. Some portals require separate signing software.</sub>

---

## Sistemski zahtevi / System requirements

Planirano za v1: macOS 14+ i USB CCID čitač sa podrškom za macOS. Jezici interfejsa: srpska latinica, srpska ćirilica, engleski i ruski.

Planned for v1: macOS 14+ and a macOS-compatible USB CCID smart card reader. Interface languages: Serbian Latin, Serbian Cyrillic, English, and Russian.

## Repozitorijumi / Repositories

| Repozitorijum / Repository | Namena / Purpose |
| --- | --- |
| mekcitac/mek | Rust jezgro, SwiftUI aplikacija u traci menija i CryptoTokenKit ekstenzija / Rust core, SwiftUI menu bar app, and CryptoTokenKit extension |
| mekcitac/docs | Korisnička i razvojna dokumentacija / User and developer documentation |
| mekcitac/mekcitac.rs | Sajt projekta / Project website |
| mekcitac/homebrew-mek | Homebrew tap |

---

<sub>
<strong>Jer nije Čelik.</strong>
<br><br>
Mek je nezavisan, besplatan softver koji održava jedan volonter. Objavljen je pod licencom GLWT, uz licence komponenti trećih strana, bez garancije. Mek nije povezan sa MUP-om, Poreskom upravom, eUpravom, RFZO-om ili autorima Čelika i nema njihovu podršku ili odobrenje.
<br><br>
Mek is independent, free software maintained by an individual volunteer and released under the GLWT license alongside third-party component licenses, without warranty. Mek is not affiliated with, endorsed by, or approved by Serbia's Ministry of Interior (MUP), Tax Administration, eUprava, RFZO, or the makers of Čelik.
</sub>
