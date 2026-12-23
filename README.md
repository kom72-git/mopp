# MOPP

Samostatny projekt mimo KTF.

## Stack

- Frontend: React + Vite (v koreni projektu)
- API: Node.js + Express v adresari `api`

## Spusteni

Kazdy projekt otevirej samostatne v vlastnim okne VS Code.
Pokud je projekt pripraveny na devcontainer, otevri ho v devcontaineru a nech mu spustit jeho vlastni porty.

V MOPP devcontaineru se po pripojeni automaticky spousti frontend i API.
Rucni prikazy nize ber jako fallback, kdyz je potrebujes spustit sam.

1. API

```bash
cd api
npm run dev
```

API bezi na `http://localhost:4000`.

2. Frontend

```bash
npm run dev
```

Frontend bezi na `http://localhost:4173`.

Frontend proxy smeruje `/api` na `http://localhost:4000`.

Fantasy kola se radi podle dne a mesice, nikoli podle poradi zapisu. Rok se urcuje od mesice zacatku turnaje; bez nastaveneho zacatku zacina sezona v cervenci. Datum kola se zadava jako `den.mesic` (napr. `17.12`).
V administraci se nejprve ulozi kolo a potom se v samostatne sekci Hokejiste vybere ulozene kolo. U kazdeho ucastnika lze zadat body nejlepsiho a nejhorsiho hokejisty po zapocteni kapitana a nepovinne jejich jmena a posty (U, O, B). Ulozena jmena z kol daneho turnaje se nabizeji pri dalsim zapisu, bez samostatneho seznamu hokejistu. Znacka C udava, zda slo o kapitana; vychozi stav je u obou nezaskrtnuty. Ulozeni hokejistu nemeni vysledky kola. Verejna tabulka Hokejiste ukazuje za jednotlive kolo oba vysledky, za mesic nebo sezonu extrema a prumery z vyplnenych hodnot zaokrouhlene na cele body. U extremu se zobrazi prvni dostupne jmeno; pri stejnem extremu ve vice kolech cervene. C u extremu znamena, ze ho alespon jednou dosahl kapitan. Body se jiz dale nenasobi.
V sekci Hokejiste se kola vybiraji podle mesice; nejdrive se nabizi nejaktualnejsi mesic a jeho kola od nejnovejsiho.
Mesicni i celkovy souhrn ukazuji maximalni procentni podil nejlepsiho hokejisty na bodech sestavy a prumer bodu nejlepsich i nejhorsich hokejistu v jednotlivych kolech.
Maxima nejlepsich a minima nejhorsich hokejistu jsou v souhrnech oddelena podle toho, zda slo o kapitana. Vybira se pouze ze zapsanych nejlepsich nebo nejhorsich hokejistu jednotlivych kol.
Do maximalniho podilu se zapocitavaji jen kola s kladnym poctem bodu sestavy a podilem od 0 do 100 %. Jednotlive kolo nadale zobrazuje skutecny podil i mimo tento rozsah; pokud sestava ziskala nula bodu, podil nelze vypocitat.
Pri shode v jednom kole lze tlacitkem + pridat dalsi hokejisty se spolecnymi body a vlastnim postem a kapitanem. Pri shode je nutne vyplnit jmena vsech hokejistu a body. Verejna tabulka zobrazi misto jmena pocet hokejistu; C znamena, ze alespon jeden z nich byl kapitan.
Pri potvrzeni nabidnuteho jmena Enterem nebo Tabem se doplni i drive ulozeny post, pokud je pro dane jmeno jednoznacny. Kapitan se automaticky nemeni.
Pri psani jmena lze hledat i podle casti prijmeni bez diakritiky a navrzene doplneni potvrdit Enterem nebo Tabem; bez potvrzeni zustava pouze napsany text.
Sloupec Nejlepsi prinos ukazuje procento bodu nejlepsiho hokejisty z celkovych bodu ucastnika v kole. V souhrnu je aritmeticky prumer podilu z kol s vyplnenymi udaji a nenulovym celkovym vysledkem; jinak se zobrazi pomlcka.
V zapisu kola sipky presouvaji kurzor mezi poli; sipky nahoru a dolu ve stejnem sloupci mezi hraci. Zaskrtavatka lze prepinat mezernikem nebo Enterem.

Preview build pouziva `http://localhost:4174` pouze kdyz spustis `npm run preview`.
Pri beznem vyvoji (`npm run dev`) tenhle port bezne nebezi.

## Porty MOPP (rychly tahak)

- MOPP slozka: /workspaces/mopp
- KTF slozka: /workspaces/ktf

I kdyz ve VS Code nekdy uvidis i dalsi porty (typicky 3001 a 5173 z jineho projektu),
pro MOPP jsou dulezite jen tyto:

- Frontend (Vite dev): `4173`
- API (Express): `4000`
- Preview (Vite preview): `4174` (jen pro `npm run preview`)

Pro bezne pouziti otevirat:

- `http://localhost:4173` (frontend)
- `http://localhost:4000` (API)

### Porty pres tlacitko Pridat port (bez terminalu)

1. Otevri panel `PORTY` ve VS Code.
2. Klikni na tlacitko `Pridat port`.
3. Zadej port `4000` a potvrď Enter.
4. Znovu klikni na `Pridat port`.
5. Zadej port `4173` a potvrď Enter.
6. U techto dvou portu nech puvod `Automaticky presmerovano` nebo `Vyvojove kontejnery`.
7. Pokud se objevi i `3001` nebo `5173`, klikni na ne pravym tlacitkem a dej `Stop Forwarding` (nebo `Remove Port`).
8. Ve sloupci `Spusteny proces` zkontroluj, ze pro MOPP mas:

- port `4000`: proces `node index.js` (API)
- port `4173`: proces `vite` (frontend)

Pokud je u portu `4000` nebo `4173` sloupec `Spusteny proces` prazdny,
port je jen presmerovany, ale aplikace na nem realne nebezi.

Poznamka:

- `Pridat port` dela jen presmerovani ve VS Code.
- Aplikace se otevre jen kdyz je za tim portem spusteny proces.

### Kde je nastaveni portu v projektu

- `package.json` - frontend dev na `4173`, preview na `4174`
- `api/index.js` - API bezi na `4000`
- `.devcontainer/devcontainer.json` - forward porty pro MOPP
- `.devcontainer/start-services.sh` - auto start + cisteni cizich procesu

## Synchronizace Google Sheet

- Lokalne: spust `npm run dev:api` a pak trojklik na logo provede `POST /api/sync-sheet`, ktery prepise `src/data/moppData.js`.
- Web ted pri nacteni i trojkliku umi sahnout na `/api/data`, ktere vraci cerstva data primo z Google Sheetu. Kvuli zmene tipu uz tedy neni potreba delat commit.
- Lokalne trojklik porad prepise `src/data/moppData.js`, aby zustal aktualni fallback pro build a lokalni vyvoj.
- Na Vercelu musi byt dostupna serverless funkce `/api/data`, ktera cte Google Sheet za behu.

### Historie uprav tipu (updatedAt pod jmenem)

- Samotny Google Sheet CSV neobsahuje cas posledni upravy bunky.
- Zakladni rezim je navazany na existujici synchronizaci (trojklik na logo): pri sync se porovnaji tipy a zmenenym tipum se prida cas synchronizace.
- Audit se uklada do `public/tip-audit.json` a API `/api/data` ho automaticky primicha do vysledku jako `updatedAt`.
- Pri prvnim zapnuti se casy zpetne nedoplni hromadne: `updatedAt` se nastavi az pri skutecne zmene tipu zachycene synchronizaci.
- Pro starsi zapasy muzes casy doplnit rucne v [src/data/tournaments.js](src/data/tournaments.js) pres `manualTipUpdatedAtByMatchId`.
- Jednodussi varianta je `manualTipTimestampEntries` s radky typu `m1, p8, 2026-06-29 17:30`.
- Format: `{ m12: { p1: '2026-06-12T09:15:00+02:00', p4: '2026-06-12T09:20:00+02:00' } }`.
- Rucni hodnoty maji prednost pred automatickym casem ze synchronizace, aby se neprepisovaly.

## Statistiky hrace (hotovo)

- Detail hrace se otevre klikem na jmeno ve stojicim poradi nebo v tabulce tipu.
- Filtr formy ma volby `5/10/15/20/25/vse` a vychozi stav je `vse`.
- V detailu hrace je souhrn formy (body, prumer, trend, index).
- V detailu hrace je vyvoj poradi hrace.
- V detailu hrace je serie bodovanych tipu (aktualni + historicke maximum).
- V detailu hrace je uspesnost typu (10/5/3/0/N) + benchmark proti prumeru.
- V detailu hrace je penezni bilance (vlozeno, vyhry, aktualni stav, potencial 1./2./3. misto).

### Co filtruje a co ne

- Filtr formy ovlivnuje vykonnostni statistiky hrace.
- Penezni bilance je celosezonni a zamerne se filtrem formy nemeni.

### Posun poradi u tipu

- Sipky posunu poradi se zobrazuji jen u vyhodnocenych zapasu.
- U neodehranych zapasu se posun poradi nezobrazuje.
