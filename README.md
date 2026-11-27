# Iltatärppi

Kesäyön kalastusaiheinen kelapeli selaimeen. Peli käyttää leikkirahaa: oikeaa rahaa ei voi voittaa eikä hävitä.

## Versiot

| Osoite | Versio | Ero |
| --- | --- | --- |
| `/` | Tavallinen | Kalastusbonukseen pääsee vain kolmella bonuskelalla. |
| `/testi/` | Testiversio | Bonuksen voi ostaa (25 × panos). Sääntösivun lopussa on kytkin, jolla kultakala tai hopeakala tulee joka heitolle. |

Versiot tallentavat saldon ja voittolistan erikseen, joten testaaminen ei sotke varsinaista peliä.

## Vienti GitHubiin

1. Luo uusi repositorio ja lataa sinne tämän kansion koko sisältö (Add file → Upload files).
2. Avaa Settings → Pages ja valitse Source: Deploy from a branch, Branch: main, kansio / (root).
3. Peli löytyy hetken päästä osoitteesta `https://KÄYTTÄJÄ.github.io/REPO/` ja testiversio osoitteesta `https://KÄYTTÄJÄ.github.io/REPO/testi/`.
4. iPhonessa: avaa osoite Safarissa → Jaa → Lisää Koti-valikkoon. Testiversio saa oman kuvakkeensa.

## Tiedostot

- `index.html` – tavallinen peli, kaikki yhdessä tiedostossa
- `testi/index.html` – testiversio
- `manifest.webmanifest`, `icon-*.png` – kotinäytön kuvake ja sovellustiedot
- `lahdekoodi/` – pelin lähdekoodi osina. Muutokset tehdään sinne, ja `node build.js` kokoaa molemmat versiot uudelleen. Pelaamiseen kansiota ei tarvita.

## Pelin luvut

- 5 × 3 kelaa, 20 voittolinjaa, panos 0,20–100 €
- Kalastusbonus keskimäärin kerran 71 pyörityksessä
- Jackpot: kultakala, 1 000 × panos, näyttäytyy noin joka 30. heitolla
- Minijackpot: hopeakala, 200 × panos, näyttäytyy noin joka 3. heitolla eli kymmenen kertaa useammin
- Teoreettinen palautus ilman jackpoteja noin 104 % keskivertokalastajalla (kelat noin 72 %, loput bonuksesta); jackpotit tulevat päälle, arviolta noin 8 prosenttiyksikköä
