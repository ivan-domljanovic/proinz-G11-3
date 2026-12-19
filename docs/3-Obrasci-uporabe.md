# 3. Obrasci uporabe

## 3.1 Dijagram obrazaca uporabe

![Dijagram obrazaca uporabe aplikacije za upravljanje izletima](./assets/diagrams/3-1-sustav-UC.svg)

**Slika 3.1. Dijagram obrazaca uporabe aplikacije za upravljanje izletima**

**PlantUML izvor:** [izvor](./puml/3-1-sustav-UC.puml)

Dijagram prikazuje granicu aplikacije, primarne aktere s lijeve strane i vanjske sustave s desne strane; strelica na pridruživanju označava tko pokreće komunikaciju. Uz svaki obrazac uporabe navedeni su funkcijski zahtjevi koje pokriva. Neprijavljeni posjetitelj može se prijaviti te pretraživati i pregledavati izlete. Prijavljeni korisnik nasljeđuje posjetitelja i uz to rezervira izlete, pregledava, mijenja i otkazuje svoje rezervacije, koristi digitalni vodič te ocjenjuje izlete i vodiče. Organizator i administrator nasljeđuju prijavljenog korisnika jer svaki korisnik ima osnovnu ulogu KORISNIK, a ostale uloge dodjeljuje administrator (AS-05). Organizator i administrator upravljaju izletima, terminima, dodatnim uslugama, vodičima, resursima i točkama interesa, pregledavaju i izvoze statistiku, a administrator upravlja rezervacijama i korisničkim ulogama. Turistički vodič (D-01) nije zaseban akter jer u aplikaciji nema vlastitih funkcionalnosti.

Slanje obavijesti e-poštom (UC-012) proširuje rezervaciju (UC-003), pregled i izmjenu rezervacije (UC-004) i upravljanje rezervacijama (UC-008) odnosom «extend», jer se izvodi samo kada je rezervacija potvrđena ili otkazana. Izvoz statistike u CSV (UC-013) proširuje pregled statistike (UC-011) odnosom «extend» kada organizator ili administrator odabere izvoz. Pružatelj identiteta Google sudjeluje u prijavi, usluga e-pošte u slanju obavijesti, a kartografska usluga u digitalnom vodiču i definiranju točaka interesa.

## 3.2 Specifikacije obrazaca uporabe

### UC-001: Prijava u sustav

| Element specifikacije             | Opis                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| :-------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Primarni akter**                | Neprijavljeni posjetitelj (A-06) ili korisnik koji već ima račun u sustavu (A-01, A-02, A-03). |
| **Sekundarni akter**              | Pružatelj identiteta Google (A-04)                                                                                                                                                                                                                                                                                                                                                                                                                    |
| **Povezani zahtjevi**             | F-001                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| **Preduvjeti**                    | Korisnik ima Google račun i nije prijavljen u aplikaciju.                                                                                                                                                                                                                                                                                                                                                                                             |
| **Glavni uspješni tok**           | 1. Korisnik odabire „Prijava putem Googlea”.<br>2. Aplikacija preusmjerava korisnika na Googleovu stranicu za prijavu.<br>3. Korisnik se prijavljuje svojim Google računom i odobrava pristup.<br>4. Google vraća korisnika u aplikaciju s potvrdom identiteta.<br>5. Aplikacija prepoznaje korisnika; ako se prijavljuje prvi put, stvara mu račun s osnovnom ulogom KORISNIK (AS-05).<br>6. Aplikacija prikazuje ime korisnika i funkcije dopuštene njegovim ulogama. |
| **Alternativni tokovi / Iznimke** | **3a — Korisnik odustaje:** korisnik zatvori Googleovu prijavu ili ne odobri pristup; vraća se u aplikaciju kao neprijavljen i radnje za prijavljene korisnike ostaju nedostupne.<br>**4a — Prijava nije uspjela:** Google nije dostupan ili vrati grešku; aplikacija prikazuje poruku da prijava nije uspjela i nudi ponovni pokušaj. |
| **Posljedice (ishod)**            | Korisnik je prijavljen i vidi funkcije dopuštene njegovim ulogama. Dodatne korisničke uloge dodjeljuje administrator (UC-014). |

### UC-002: Pretraživanje i pregled izleta

| Element specifikacije | Opis |
| :--- | :--- |
| **Primarni akter** | Neprijavljeni posjetitelj (A-06), prijavljeni korisnik (A-01). |
| **Povezani zahtjevi** | F-002, F-003 |
| **Preduvjeti** | Nema; pretraživanje je dostupno i neprijavljenim korisnicima (AS-01). |
| **Glavni uspješni tok** | 1. Korisnik otvara popis izleta; aplikacija prikazuje dostupne izlete.<br>2. Korisnik unosi kriterije pretrage, npr. vrsta aktivnosti „biciklistička tura”, termin u svibnju, cijena do 50 € i 3 sudionika.<br>3. Aplikacija prikazuje izlete i termine koji odgovaraju zadanim kriterijima, uz informaciju o raspoloživosti mjesta.<br>4. Korisnik odabire jedan izlet.<br>5. Aplikacija prikazuje detalje izleta (naziv, opis, kategorija, lokacija) i sve njegove termine s datumom, vremenom, trajanjem, mjestom polaska, cijenom i brojem slobodnih mjesta. |
| **Alternativni tokovi / Iznimke** | **3a — Nema rezultata:** Nijedan izlet ne odgovara kriterijima; aplikacija prikazuje poruku da nema rezultata, a korisnik mijenja kriterije i nastavlja od koraka 2.<br>**5a — Termin je popunjen:** Aplikacija prikazuje da nema slobodnih mjesta, ali korisnik i dalje može odabrati termin i podnijeti zahtjev za rezervaciju (UC-003). |
| **Posljedice (ishod)** | Podaci se ne mijenjaju. Korisnik vidi detalje odabranog izleta i može krenuti s rezervacijom (UC-003). |




### UC-003: Rezervacija izleta

| Element specifikacije | Opis |
| :-- | :-- |
| **Primarni akter** | Korisnik (A-01) |
| **Sekundarni akter** | Usluga e-pošte (A-05), putem UC-012. |
| **Povezani zahtjevi** | F-004, F-005, F-007, F-021 |
| **Preduvjeti** | Korisnik je prijavljen u aplikaciju (UC-001) i odabrao je izlet s dostupnim terminom (UC-002). Termin može biti popunjen. |
| **Glavni uspješni tok** | 1. Korisnik odabire termin izleta i mogućnost „Rezerviraj”.<br>2. Aplikacija prikazuje obrazac za unos broja sudionika i odabir dodatnih usluga.<br>3. Korisnik unosi broj sudionika, npr. 3, i odabire dodatne usluge, npr. najam bicikla.<br>4. Aplikacija prikazuje sažetak rezervacije i ukupnu cijenu.<br>5. Korisnik potvrđuje rezervaciju.<br>6. Aplikacija provjerava raspoloživost mjesta i sprema rezervaciju. Ako ima dovoljno mjesta, rezervacija dobiva status `POTVRDENO`, a broj slobodnih mjesta smanjuje se za broj sudionika.<br>7. Aplikacija prikazuje potvrdu rezervacije s njezinim podacima i statusom.<br>8. Aplikacija šalje potvrdu rezervacije e-poštom (UC-012). |
| **Alternativni tokovi / Iznimke** | **1a — Termin je već prošao:** Aplikacija ne dopušta rezervaciju termina čiji su datum i vrijeme već prošli.<br>**3a — Neispravan broj sudionika:** Korisnik unosi nevaljan broj sudionika; aplikacija prikazuje pogrešku i traži ispravak.<br>**5a — Korisnik odustaje:** Korisnik odustaje od rezervacije; podaci se ne spremaju.<br>**6a — Nema dovoljno slobodnih mjesta:** Aplikacija sprema rezervaciju sa statusom `ZAHTJEV`, bez zauzimanja mjesta, i prikazuje korisniku da je rezervacija na listi čekanja. Kada se oslobode mjesta, sustav potvrđuje zahtjeve redoslijedom podnošenja, ako stanu u slobodna mjesta, i šalje potvrdu e-poštom (UC-012).<br>**6b — Mjesta su se popunila tijekom rezervacije:** Drugi korisnik istovremeno rezervira posljednja slobodna mjesta. Aplikacija sprječava prekoračenje kapaciteta i obrađuje rezervaciju prema toku 6a.<br>**8a — Slanje e-pošte nije uspjelo:** Rezervacija ostaje potvrđena i vidljiva u pregledu rezervacija (UC-004), ali aplikacija ne uspijeva poslati poruku. |
| **Posljedice (ishod)** | Rezervacija je spremljena sa statusom `POTVRDENO` ako ima dovoljno slobodnih mjesta ili `ZAHTJEV` ako ih nema. Samo potvrđene rezervacije zauzimaju mjesta. Za potvrđenu rezervaciju pokreće se slanje e-pošte, a rezervacija sa statusom `ZAHTJEV` može se automatski potvrditi nakon oslobađanja kapaciteta. |



### UC-004: Pregled, izmjena i otkazivanje rezervacije

| Element specifikacije | Opis |
| :-- | :-- |
| **Primarni akter** | Korisnik (A-01) |
| **Sekundarni akter** | Usluga e-pošte (A-05), putem UC-012. |
| **Povezani zahtjevi** | F-006, F-007, F-022, F-023 |
| **Preduvjeti** | Korisnik je prijavljen u aplikaciju (UC-001). |
| **Glavni uspješni tok** | 1. Korisnik otvara „Moje rezervacije”.<br>2. Aplikacija prikazuje popis korisnikovih rezervacija sa statusima (`ZAHTJEV`, `POTVRDENO`, `OTKAZANO`, `REALIZIRANO`).<br>3. Korisnik odabire jednu rezervaciju.<br>4. Aplikacija prikazuje podatke rezervacije: izlet, termin, broj sudionika, dodatne usluge, ukupnu cijenu i status.<br>5. Korisnik odabire mogućnost izmjene rezervacije.<br>6. Korisnik mijenja broj sudionika i/ili dodatne usluge te potvrđuje izmjenu. Termin rezervacije ne može se promijeniti.<br>7. Aplikacija provjerava raspoloživost kapaciteta, ažurira podatke rezervacije i ponovno izračunava ukupnu cijenu. Ako ima dovoljno mjesta, rezervacija dobiva ili zadržava status `POTVRDENO`.<br>8. Aplikacija prikazuje ažurirane podatke i status rezervacije te, ako je rezervacija potvrđena, šalje potvrdu e-poštom (UC-012). |
| **Alternativni tokovi / Iznimke** | **2a — Nema rezervacija:** Aplikacija prikazuje poruku da korisnik još nema rezervacija.<br>**5a — Samo pregled rezervacije:** Korisnik ne odabire izmjenu ni otkazivanje; podaci ostaju nepromijenjeni.<br>**5b — Otkazivanje rezervacije:** Korisnik odabire „Otkaži rezervaciju”. Aplikacija traži potvrdu otkazivanja. Nakon potvrde status se mijenja u `OTKAZANO`. Ako je rezervacija bila potvrđena, oslobađaju se zauzeta mjesta i sustav obrađuje listu čekanja (F-021). Aplikacija šalje korisniku obavijest o otkazivanju e-poštom (UC-012).<br>**5c — Rezervaciju nije moguće mijenjati ili otkazati:** Rezervacija je već otkazana ili realizirana; aplikacija ne dopušta izmjenu ni otkazivanje.<br>**6a — Korisnik odustaje od izmjene:** Rezervacija ostaje nepromijenjena.<br>**6b — Neispravan broj sudionika:** Korisnik unosi nevaljan broj sudionika; aplikacija prikazuje pogrešku i traži ispravak.<br>**7a — Nema dovoljno slobodnih mjesta:** Aplikacija sprema izmijenjenu rezervaciju sa statusom `ZAHTJEV`, bez zauzimanja mjesta, i prikazuje korisniku da je rezervacija na listi čekanja.<br>**7b — Oslobađanje mjesta nakon izmjene:** Ako se smanjenjem broja sudionika oslobode mjesta, sustav automatski obrađuje rezervacije s liste čekanja (F-021). |
| **Posljedice (ishod)** | Korisnik može pregledati svoje rezervacije, izmijeniti broj sudionika i dodatne usluge ili otkazati rezervaciju. Nakon izmjene ažuriraju se podaci, ukupna cijena i status rezervacije te zauzetost kapaciteta. Oslobađanjem mjesta sustav automatski obrađuje listu čekanja. Za potvrđenu izmijenjenu rezervaciju šalje se potvrda e-poštom, a za otkazanu obavijest o otkazivanju. |

### UC-005: Korištenje digitalnog vodiča

| Element specifikacije | Opis |
| :-- | :-- |
| **Primarni akter** | Prijavljeni korisnik (A-01). |
| **Sekundarni akter** | Kartografska usluga (A-07). |
| **Povezani zahtjevi** | F-008 |
| **Preduvjeti** | Korisnik je prijavljen u aplikaciju (UC-001), otvorio je izlet za koji su definirane točke interesa (UC-010) i koristi aplikaciju na mobilnom uređaju. |
| **Glavni uspješni tok** | 1. Korisnik otvara odabrani izlet i odabire „Digitalni vodič”.<br>2. Aplikacija traži dopuštenje za pristup lokaciji uređaja.<br>3. Korisnik dopušta pristup lokaciji.<br>4. Aplikacija prikazuje kartu s trenutačnim položajem korisnika i točkama interesa izleta.<br>5. Korisnik se kreće, a aplikacija ažurira njegov položaj na karti.<br>6. 6. Kada je korisnik na manje od 50 m od točke interesa, aplikacija automatski prikazuje njezin naziv i kratak opis.<br>7. Korisnik zatvara informacije i nastavlja izlet; postupak se ponavlja od koraka 5. |
| **Alternativni tokovi / Iznimke** | **3a — Pristup lokaciji odbijen:** Aplikacija prikazuje kartu s točkama interesa bez položaja korisnika. Korisnik može ručno odabrati točku interesa i pregledati njezine informacije.<br>**4a — Karta nije dostupna:** Aplikacija prikazuje popis točaka interesa s pripadajućim informacijama.<br>**5a — Lokacija nije dostupna:** Ako uređaj ne može odrediti trenutačni položaj, aplikacija prikazuje poruku da lokacija nije dostupna. Korisnik i dalje može pregledavati točke interesa na karti. |
| **Posljedice (ishod)** | Podaci se ne mijenjaju. Korisnik tijekom izleta može pratiti svoj položaj na karti i dobivati informacije o točkama interesa u svojoj blizini. |


### UC-006: Upravljanje izletima

| Element specifikacije | Opis |
| :-- | :-- |
| **Primarni akter** | Administrator (A-03), organizator (A-02). |
| **Povezani zahtjevi** | F-009, F-012 |
| **Preduvjeti** | Akter je prijavljen u aplikaciju (UC-001) i ima ulogu administratora ili organizatora. |
| **Glavni uspješni tok** | 1. Akter otvara stranicu za upravljanje izletima.<br>2. Aplikacija prikazuje popis izleta: administratoru sve izlete, a organizatoru samo njegove.<br>3. Akter odabire mogućnost „Novi izlet”.<br>4. Akter unosi podatke o izletu: naziv, opis, kategoriju i lokaciju te odabire točke interesa i dodatne usluge koje pripadaju izletu. Termini izleta s trajanjem, cijenom i kapacitetom definiraju se zasebno (UC-007).<br>5. Akter potvrđuje unos i sprema izlet.<br>6. Aplikacija provjerava unesene podatke, sprema izlet i prikazuje ga u ponudi. |
| **Alternativni tokovi / Iznimke** | **3a — Izmjena postojećeg izleta:** Akter odabire postojeći izlet, mijenja njegove podatke i sprema promjene. Aplikacija prikazuje ažurirane podatke.<br>**3b — Brisanje izleta:** Akter odabire postojeći izlet i mogućnost „Obriši”. Nakon potvrde aplikacija uklanja izlet iz ponude.<br>**3c — Organizator pokušava uređivati tuđi izlet:** Aplikacija odbija izmjenu ili brisanje izleta koji ne pripada organizatoru (F-012).<br>**6a — Neispravni podaci:** Ako nedostaje obavezno polje ili je unesena neispravna vrijednost, aplikacija prikazuje pogrešku i ne sprema izlet. |
| **Posljedice (ishod)** | Izlet je dodan, izmijenjen ili uklonjen iz ponude. Administrator može upravljati svim izletima, dok organizator može upravljati samo vlastitim izletima. |



**Administratorsko sučelje.** Stranica **Upravljanje izletima** prikazuje kartice izleta i omogućuje pretragu po ID-u. Kartica ima gumbe **Uredi** i **Obriši**. Pri uređivanju se prikazuju podaci odabranog izleta, njegove atrakcije i dodatne usluge. Gumb **Uredi termine** otvara zaseban prikaz termina tog izleta. Kartica izleta dobiva žuti obrub ako barem jednom njegovom terminu nedostaje vodič. Pri brisanju kroz sučelje termini se brišu redom prije izleta. Ako neki zahtjev ne uspije, sučelje prikazuje koliko je termina već obrisano.

### UC-007: Upravljanje terminima i dodatnim uslugama

| Element specifikacije | Opis |
| :-- | :-- |
| **Primarni akter** | Administrator (A-03), organizator (A-02). |
| **Povezani zahtjevi** | F-010 |
| **Preduvjeti** | Akter je prijavljen u aplikaciju (UC-001) i izlet postoji (UC-006). |
| **Glavni uspješni tok** | 1. Akter odabire izlet za koji želi definirati termin.<br>2. Aplikacija prikazuje postojeće termine i mogućnost dodavanja novog termina.<br>3. Akter unosi datum i vrijeme održavanja, trajanje, mjesto polaska, cijenu, maksimalan broj sudionika i potreban broj vodiča, npr. 15. 5. 2027. u 9:00, 180 minuta, polazak s Trga bana Jelačića, 45 €, 20 mjesta i 2 vodiča.<br>4. Akter izletu dodaje dostupne dodatne usluge s pripadajućim cijenama, npr. organizirani prijevoz 10 € i najam bicikla 15 €.<br>5. Akter potvrđuje unos i sprema promjene.<br>6. Aplikacija provjerava unesene podatke, sprema termin i dodatne usluge te ih prikazuje korisnicima prilikom pregledavanja i rezervacije izleta (UC-002, UC-003). |
| **Alternativni tokovi / Iznimke** | **2a — Izmjena postojećeg termina:** Akter odabire postojeći termin, mijenja njegove podatke i sprema promjene. Aplikacija provjerava unesene podatke i ažurira termin.<br>**2b — Brisanje termina:** Akter odabire postojeći termin i mogućnost brisanja. Ako za termin postoje rezervacije, aplikacija ne dopušta brisanje.<br>**3a — Termin u prošlosti:** Akter unosi datum i vrijeme koji su već prošli; aplikacija prikazuje pogrešku i ne sprema termin.<br>**3b — Smanjenje kapaciteta ispod broja rezerviranih mjesta:** Aplikacija odbija promjenu jer kapacitet ne može biti manji od broja mjesta zauzetih potvrđenim rezervacijama.<br>**3c — Neispravni podaci:** Akter unosi neispravnu cijenu, kapacitet ili drugi obavezni podatak; aplikacija prikazuje pogrešku i ne sprema promjene. |
| **Posljedice (ishod)** | Izlet ima dodane, izmijenjene ili uklonjene termine te ažurirane cijene, kapacitete i dodatne usluge. Korisnici vide aktualne podatke prilikom pregledavanja i rezervacije izleta. |


**Administratorsko sučelje.** Popis termina omogućuje dodavanje termina te zasebno uređivanje i brisanje svakog termina. Slobodna mjesta prikazuju se u crveno obrubljenom polju samo za čitanje. Ako je uneseni kapacitet manji od broja zauzetih mjesta, obrazac označava polje i prikazuje najmanji dopušteni kapacitet. Prazno polje potrebnog broja vodiča ima žuti obrub. Žuti obrub kartice termina označava nedostatak nekog obaveznog podatka ili vodiča. Nakon brisanja, klik na **Osvježi** ponovno učitava termine i uklanja prethodnu potvrdu o brisanju. Pripadnost dodatnih usluga uređuje se na izletu. Kod dodavanja nove usluge postojećem izletu, sučelje sprema uslugu i odmah pokušava spremiti vezu s izletom.

### UC-008: Upravljanje rezervacijama

| Element specifikacije | Opis |
| :-- | :-- |
| **Primarni akter** | Administrator (A-03). |
| **Sekundarni akter** | Usluga e-pošte (A-05), putem UC-012. |
| **Povezani zahtjevi** | F-007, F-011, F-021 |
| **Preduvjeti** | Administrator je prijavljen u aplikaciju (UC-001). |
| **Glavni uspješni tok** | 1. Administrator otvara pregled rezervacija.<br>2. Aplikacija prikazuje popis rezervacija s podacima o izletu, terminu, korisniku, broju sudionika i statusu.<br>3. Administrator filtrira rezervacije prema izletu, terminu ili statusu.<br>4. Administrator odabire potvrđenu rezervaciju nekog korisnika i otkazuje je, odnosno mijenja njezin status iz `POTVRDENO` u `OTKAZANO`.<br>5. Aplikacija provjerava dopuštenost promjene i sprema novi status. Budući da je rezervacija bila potvrđena, aplikacija oslobađa zauzeta mjesta i automatski obrađuje listu čekanja (F-021).<br>6. Aplikacija šalje korisniku obavijest o otkazivanju e-poštom (UC-012).<br>7. Korisnik vidi ažurirani status u svojim rezervacijama (UC-004). |
| **Alternativni tokovi / Iznimke** | **3a — Nema rezultata:** Nijedna rezervacija ne odgovara odabranim kriterijima; aplikacija prikazuje poruku da nema rezultata.<br>**4a — Označavanje realiziranog izleta:** Administrator nakon održanog izleta mijenja status rezervacije iz `POTVRDENO` u `REALIZIRANO`. Aplikacija sprema promjenu, a korisnik nakon toga može ocijeniti izlet i vodiča (UC-015, UC-016).<br>**4b — Potvrda zahtjeva:** Administrator mijenja status rezervacije iz `ZAHTJEV` u `POTVRDENO`. Ako ima dovoljno slobodnih mjesta, aplikacija sprema promjenu i šalje korisniku potvrdu e-poštom (UC-012).<br>**4c — Otkazivanje zahtjeva:** Administrator mijenja status rezervacije iz `ZAHTJEV` u `OTKAZANO`. Zahtjev nije zauzimao mjesta pa se kapacitet termina ne mijenja; aplikacija šalje korisniku obavijest o otkazivanju e-poštom (UC-012).<br>**4d — Nedopuštena promjena statusa:** Administrator pokušava napraviti nedopuštenu promjenu, npr. iz `OTKAZANO` u `REALIZIRANO`. Aplikacija odbija promjenu i prikazuje poruku o pogrešci.<br>**5a — Nema dovoljno slobodnih mjesta za potvrdu:** Ako administrator pokušava potvrditi rezervaciju sa statusom `ZAHTJEV`, a nema dovoljno mjesta, aplikacija ne dopušta potvrdu i zadržava postojeći status. |
| **Posljedice (ishod)** | Status rezervacije ažuriran je i vidljiv korisniku. Otkazivanjem potvrđene rezervacije oslobađaju se mjesta, a sustav automatski obrađuje listu čekanja. Nijedna promjena statusa ne smije uzrokovati prekoračenje kapaciteta termina. Korisnik prima obavijest e-poštom o potvrdi ili otkazivanju rezervacije. |

                                                                                                                                                                                         
### UC-009: Dodjela vodiča i evidencija resursa

| Element specifikacije | Opis |
| :-- | :-- |
| **Primarni akter** | Organizator (A-02), administrator (A-03). |
| **Povezani zahtjevi** | F-013, F-014 |
| **Preduvjeti** | Akter je prijavljen u aplikaciju (UC-001) i postoji izlet s definiranim terminom (UC-006, UC-007). Vodiči su korisnici kojima je administrator dodijelio ulogu vodiča (AS-04). |
| **Glavni uspješni tok** | 1. Akter odabire izlet i termin.<br>2. Aplikacija prikazuje potreban broj vodiča i popis korisnika koji imaju ulogu vodiča.<br>3. Akter odabire vodiče koje želi dodijeliti terminu.<br>4. Aplikacija provjerava njihovu raspoloživost, sprema dodjelu i prikazuje dodijeljene vodiče uz termin.<br>5. Akter otvara pregled resursa, npr. prijevoza i opreme.<br>6. Aplikacija prikazuje ukupnu količinu pojedinog resursa i njegovu raspoloživost u odabranom terminu.<br>7. Akter dodjeljuje potrebnu količinu resursa terminu, npr. 2 od 3 raspoloživa kombija.<br>8. Aplikacija provjerava raspoloživost resursa, sprema dodjelu i ažurira evidenciju zauzetosti. |
| **Alternativni tokovi / Iznimke** | **2a — Nema dovoljno raspoloživih vodiča:** Aplikacija prikazuje koliko vodiča nedostaje. Akter može dodijeliti raspoložive vodiče ili odustati od dodjele.<br>**3a — Vodič je već zauzet:** Akter pokušava dodijeliti vodiča koji je zauzet u terminu koji se vremenski preklapa. Aplikacija odbija dodjelu i prikazuje poruku o nedostupnosti.<br>**3b — Prekoračen potreban broj vodiča:** Akter pokušava dodijeliti više vodiča nego što je predviđeno za termin. Aplikacija ne dopušta dodjelu.<br>**3c — Odabrani korisnik nije vodič:** Akter pokušava dodijeliti korisnika koji nema ulogu vodiča. Aplikacija odbija dodjelu.<br>**7a — Nema dovoljno raspoloživih resursa:** Akter traži veću količinu resursa nego što je slobodno u terminima koji se vremenski preklapaju s odabranim. Aplikacija odbija dodjelu i ne sprema promjene.<br>**7b — Akter odustaje:** Akter prekida dodjelu resursa bez spremanja promjena. |
| **Posljedice (ishod)** | Termin ima evidentirane dodijeljene vodiče i resurse. Sustav ažurira njihovu zauzetost i sprječava dodjelu resursa iznad raspoloživih količina u vremenski preklapajućim terminima. |


**Dodjela kroz obrazac termina.** Kartica termina prikazuje imena vodiča i njihov broj u odnosu na potreban broj. U **Uredi termin** učitavaju se spremljeni vodiči. Akter iz padajućeg izbornika bira vodiča, dodaje ga gumbom **+** ili uklanja gumbom **Ukloni**. Gumb **+** je onemogućen dok je potreban broj prazan ili kad je dosegnut. Ako se potreban broj smanji ispod broja odabranih vodiča, prije spremanja treba ukloniti višak. **Spremi termin** šalje podatke i promjene dodjele jednim zahtjevom. Ako je vodič već dodijeljen drugom terminu koji se vremenski preklapa, poslužitelj odbija spremanje, a obrazac zadržava odabir. Odgovor `GET /api/izleti/{id}/termini` sadrži `potrebanBrojVodica` i `vodici` s ID-jem, imenom, prezimenom i adresom avatara ako postoji. Zahtjev za spremanje promijenjene dodjele šalje ID-eve. Prazna lista uklanja sve prethodne dodjele.

### UC-010: Definiranje točaka interesa

| Element specifikacije | Opis |
| :-- | :-- |
| **Primarni akter** | Administrator (A-03), organizator (A-02). |
| **Sekundarni akter** | Kartografska usluga (A-07). |
| **Povezani zahtjevi** | F-015 |
| **Preduvjeti** | Akter je prijavljen u aplikaciju (UC-001) i izlet postoji (UC-006). Organizator može uređivati točke interesa samo za vlastite izlete. |
| **Glavni uspješni tok** | 1. Akter odabire izlet i mogućnost „Dodaj točku interesa”.<br>2. Aplikacija prikazuje obrazac za unos podataka o točki interesa.<br>3. Akter unosi naziv i kratak opis, npr. „Kula Lotrščak – srednjovjekovna kula s koje svaki dan u podne puca top”.<br>4. Akter odabire lokaciju točke interesa na karti.<br>5. Akter potvrđuje unos i sprema točku interesa.<br>6. Aplikacija provjerava unesene podatke, sprema točku s geografskim koordinatama i prikazuje je na karti izleta i u digitalnom vodiču (UC-005). |
| **Alternativni tokovi / Iznimke** | **4a — Karta nije dostupna:** Akter ručno unosi geografske koordinate točke interesa (geografsku širinu i dužinu).<br>**5a — Lokacija nije zadana:** Akter nije odabrao lokaciju ni unio koordinate. Aplikacija prikazuje pogrešku i ne sprema točku interesa.<br>**5b — Neispravni podaci:** Nedostaje obavezan podatak ili su koordinate neispravne. Aplikacija prikazuje pogrešku i traži ispravak.<br>**5c — Organizator pokušava uređivati tuđi izlet:** Aplikacija odbija dodavanje ili izmjenu točaka interesa za izlet koji ne pripada organizatoru. |
| **Posljedice (ishod)** | Izlet ima novu točku interesa s pripadajućim podacima i geografskim koordinatama. Korisnici je mogu vidjeti na karti i dobiti informacije o njoj putem digitalnog vodiča (UC-005). |


### UC-011: Pregled statistike

| Element specifikacije | Opis |
| :-- | :-- |
| **Primarni akter** | Organizator (A-02), administrator (A-03). |
| **Povezani zahtjevi** | F-016 |
| **Preduvjeti** | Akter je prijavljen u aplikaciju (UC-001) i ima ulogu organizatora ili administratora. |
| **Glavni uspješni tok** | 1. Akter otvara pregled statistike.<br>2. Aplikacija prikazuje mogućnost odabira razdoblja za koje se želi pregledati statistika.<br>3. Akter odabire razdoblje, npr. svibanj 2027.<br>4. Aplikacija prikazuje statistiku za odabrano razdoblje: organizatoru za njegove izlete, a administratoru za sve izlete. Statistika obuhvaća broj rezervacija, popunjenost termina, ostvareni prihod te najtraženije aktivnosti i dodatne usluge.<br>5. Akter pregledava prikazane podatke i po potrebi odabire izvoz statistike u CSV formatu (UC-013). |
| **Alternativni tokovi / Iznimke** | **4a — Nema podataka:** Za odabrano razdoblje nema podataka o rezervacijama. Aplikacija prikazuje poruku da nema podataka, a akter može odabrati drugo razdoblje.<br>**4b — Neispravno razdoblje:** Akter odabire neispravan vremenski raspon, npr. početni datum nakon završnog. Aplikacija prikazuje pogrešku i traži ispravak. |
| **Posljedice (ishod)** | Podaci se ne mijenjaju. Organizator ima pregled statistike vlastitih izleta, a administrator statistike svih izleta za odabrano razdoblje, uz mogućnost izvoza u CSV formatu (UC-013). |
### UC-012: Slanje obavijesti e-poštom

| Element specifikacije | Opis |
| :-- | :-- |
| **Primarni akter** | Nema izravnog primarnog aktera; slanje se pokreće nakon potvrde rezervacije (UC-003, UC-004, UC-008), automatskog potvrđivanja s liste čekanja (F-021) ili otkazivanja rezervacije (UC-004, UC-008). |
| **Sekundarni akter** | Usluga e-pošte (A-05). |
| **Povezani zahtjevi** | F-007, F-021 |
| **Preduvjeti** | Rezervacija je potvrđena ili otkazana. |
| **Glavni uspješni tok** | 1. Aplikacija priprema poruku: za potvrđenu rezervaciju potvrdu s podacima o izletu, terminu, broju sudionika, dodatnim uslugama, ukupnoj cijeni i statusu, a za otkazanu rezervaciju obavijest o otkazivanju s podacima o rezervaciji.<br>2. Aplikacija šalje poruku na e-adresu korisnika putem usluge e-pošte.<br>3. Usluga e-pošte prihvaća poruku za slanje.<br>4. Aplikacija završava postupak slanja obavijesti. |
| **Alternativni tokovi / Iznimke** | **2a — Usluga e-pošte nije dostupna:** Aplikacija ne uspijeva poslati poruku. Status rezervacije se ne mijenja i korisnik ga može pregledati u svojim rezervacijama (UC-004).<br>**2b — Nedostaje e-adresa korisnika:** Aplikacija ne može poslati poruku, a status rezervacije se ne mijenja. |
| **Posljedice (ishod)** | Obavijest o potvrdi ili otkazivanju rezervacije poslana je putem usluge e-pošte. Status rezervacije ne mijenja se zbog uspjeha ili neuspjeha slanja poruke. |

### UC-013: Izvoz statistike u CSV

| Element specifikacije | Opis |
| :-- | :-- |
| **Primarni akter** | Organizator (A-02), administrator (A-03). |
| **Povezani zahtjevi** | F-017 |
| **Preduvjeti** | Akter je prijavljen u aplikaciju (UC-001) i pregledava statistiku za odabrano razdoblje (UC-011). |
| **Glavni uspješni tok** | 1. Akter odabire mogućnost „Izvezi u CSV”.<br>2. Aplikacija priprema CSV datoteku s istim statističkim podacima koji su akteru prikazani za odabrano razdoblje: organizatoru za njegove izlete, a administratoru za sve izlete. Datoteka uključuje broj rezervacija, popunjenost, ostvareni prihod te najtraženije aktivnosti i dodatne usluge.<br>3. Aplikacija omogućuje preuzimanje datoteke.<br>4. Akter preuzima CSV datoteku na svoj uređaj. |
| **Alternativni tokovi / Iznimke** | **1a — Nema podataka:** Za odabrano razdoblje nema podataka za izvoz. Aplikacija prikazuje poruku da nema podataka za izvoz.<br>**3a — Izvoz nije uspio:** Aplikacija ne uspijeva pripremiti datoteku i prikazuje poruku o pogrešci. Akter može ponovno pokušati. |
| **Posljedice (ishod)** | Akter je preuzeo CSV datoteku sa statistikom koja mu je prikazana. Podaci u sustavu ostaju nepromijenjeni. |


### UC-014: Upravljanje korisničkim ulogama

| Element specifikacije | Opis |
| :-- | :-- |
| **Primarni akter** | Administrator (A-03). |
| **Povezani zahtjevi** | F-018 |
| **Preduvjeti** | Administrator je prijavljen u aplikaciju (UC-001). Korisnik kojem se dodjeljuje uloga već ima račun u sustavu. |
| **Glavni uspješni tok** | 1. Administrator otvara upravljanje korisnicima.<br>2. Aplikacija prikazuje popis registriranih korisnika i njihovih uloga.<br>3. Administrator odabire korisnika kojem želi promijeniti ovlasti.<br>4. Aplikacija prikazuje njegove trenutačne uloge.<br>5. Administrator dodjeljuje ili uklanja ulogu vodiča, organizatora ili administratora.<br>6. Aplikacija sprema promjene i ažurira korisničke ovlasti.<br>7. Korisniku su dostupne funkcionalnosti u skladu s dodijeljenim ulogama. |
| **Alternativni tokovi / Iznimke** | **3a — Korisnik ne postoji:** Aplikacija ne pronalazi odabranog korisnika i prikazuje poruku da korisnik ne postoji.<br>**5a — Administrator odustaje:** Promjene korisničkih uloga ne spremaju se.<br>**5b — Uklanjanje osnovne uloge:** Osnovna uloga KORISNIK ne može se ukloniti; aplikacija je zadržava uz ostale odabrane uloge.<br>**6a — Neovlašten pristup:** Korisnik bez administratorskih ovlasti pokušava promijeniti uloge. Aplikacija odbija radnju i ne mijenja podatke. |
| **Posljedice (ishod)** | Korisnik ima ažurirane uloge i pripadajuće ovlasti. Funkcionalnosti sustava dostupne su samo korisnicima s odgovarajućim ovlastima. |


### UC-015: Ocjenjivanje i recenziranje izleta

| Element specifikacije | Opis |
| :-- | :-- |
| **Primarni akter** | Prijavljeni korisnik (A-01). |
| **Povezani zahtjevi** | F-019 |
| **Preduvjeti** | Korisnik je prijavljen u aplikaciju (UC-001) i ima vlastitu rezervaciju za izlet sa statusom `REALIZIRANO`. |
| **Glavni uspješni tok** | 1. Korisnik otvara „Moje rezervacije” (UC-004) i odabire rezervaciju sa statusom `REALIZIRANO`.<br>2. Korisnik odabire mogućnost „Ocijeni izlet”.<br>3. Aplikacija prikazuje obrazac za ocjenu i komentar.<br>4. Korisnik unosi ocjenu od 1 do 5 i komentar, npr. ocjena 5 i „Odličan vodič i lijepa ruta”.<br>5. Korisnik potvrđuje unos.<br>6. Aplikacija provjerava unesene podatke, sprema recenziju i prikazuje je uz izlet. |
| **Alternativni tokovi / Iznimke** | **1a — Rezervacija nije realizirana:** Aplikacija ne dopušta ocjenjivanje ako rezervacija nema status `REALIZIRANO`.<br>**1b — Recenzija već postoji:** Za odabranu rezervaciju već postoji recenzija izleta; aplikacija ne dopušta dodavanje nove.<br>**4a — Neispravni podaci:** Ocjena nije između 1 i 5, komentar nedostaje ili je dulji od 500 znakova. Aplikacija prikazuje pogrešku i traži ispravak.<br>**5a — Korisnik odustaje:** Ocjena i recenzija ne spremaju se.<br>**6a — Izmjena ili brisanje recenzije:** Korisnik može izmijeniti ili obrisati vlastitu recenziju; tuđe recenzije ne može mijenjati ni brisati. |
| **Posljedice (ishod)** | Ocjena i recenzija izleta spremljene su u sustav i dostupne za pregled drugim korisnicima. |


### UC-016: Ocjenjivanje i recenziranje vodiča

| Element specifikacije | Opis |
| :-- | :-- |
| **Primarni akter** | Prijavljeni korisnik (A-01). |
| **Povezani zahtjevi** | F-020 |
| **Preduvjeti** | Korisnik je prijavljen u aplikaciju (UC-001) i ima vlastitu rezervaciju sa statusom `REALIZIRANO` za termin kojem je odabrani vodič bio dodijeljen. |
| **Glavni uspješni tok** | 1. Korisnik otvara „Moje rezervacije” (UC-004) i odabire rezervaciju sa statusom `REALIZIRANO`.<br>2. Aplikacija prikazuje vodiče dodijeljene terminu te rezervacije.<br>3. Korisnik odabire vodiča i mogućnost „Ocijeni vodiča”.<br>4. Korisnik unosi ocjenu od 1 do 5 i komentar.<br>5. Korisnik potvrđuje unos.<br>6. Aplikacija provjerava unesene podatke, sprema recenziju i prikazuje je uz vodiča. |
| **Alternativni tokovi / Iznimke** | **1a — Rezervacija nije realizirana:** Aplikacija ne dopušta ocjenjivanje ako rezervacija nema status `REALIZIRANO`.<br>**3a — Vodič nije vodio termin:** Odabrani korisnik nije bio dodijeljen terminu rezervacije; aplikacija odbija recenziju.<br>**3b — Recenzija već postoji:** Za istu rezervaciju i vodiča već postoji recenzija; aplikacija ne dopušta dodavanje nove.<br>**4a — Neispravni podaci:** Ocjena nije između 1 i 5, komentar nedostaje ili je dulji od 500 znakova. Aplikacija prikazuje pogrešku i traži ispravak.<br>**5a — Korisnik odustaje:** Ocjena i recenzija ne spremaju se.<br>**6a — Izmjena ili brisanje recenzije:** Korisnik može izmijeniti ili obrisati vlastitu recenziju; tuđe recenzije ne može mijenjati ni brisati. |
| **Posljedice (ishod)** | Ocjena i recenzija vodiča spremljene su u sustav i dostupne za pregled drugim korisnicima. |



## 3.3 Provjera dosljednosti obrazaca uporabe

| Provjera   | Pitanje za tim                                                                                                              |
| ---------- | --------------------------------------------------------------------------------------------------------------------------- |
| Zahtjev    | Je li svaki važan obrazac uporabe povezan s postojećim zahtjevom?                                                           |
| Akter      | Odgovara li akter naveden ovdje prethodno utvrđenoj ulozi i dopuštenoj interakciji?                                         |
| Aplikacija | Može li tim demonstrirati opisani glavni rezultat i važnu alternativu ili je opis jasno označen kao trenutačno oblikovanje? |

---

| Provjera | Rezultat |
| --- | --- |
| Zahtjev | Svih 16 obrazaca uporabe poziva se na postojeće zahtjeve iz odjeljka 2.1, a svaki funkcijski zahtjev F-001 do F-023 pokriven je barem jednim obrascem uporabe. |
| Akter | Akteri u obrascima uporabe i na dijagramu 3.1 odgovaraju akterima A-01 do A-07 iz odjeljka 2.3. Turistički vodič (D-01) je dionik bez zasebnih obrazaca uporabe. |
| Aplikacija | Poslužitelj trenutačno ostvaruje pregled i pretraživanje izleta (UC-002), upravljanje izletima, terminima i dodatnim uslugama (UC-006, UC-007), stvaranje, izmjenu i otkazivanje rezervacija s listom čekanja (UC-003, UC-004), dodjelu vodiča i resursa (UC-009), unos točaka interesa (UC-010), upravljanje ulogama (UC-014) i recenzije (UC-015, UC-016). Ostali obrasci uporabe (UC-005, UC-008, UC-011, UC-012, UC-013) opisuju trenutačno oblikovanje. |



