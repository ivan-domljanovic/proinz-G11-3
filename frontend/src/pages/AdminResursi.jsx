import { useEffect, useState } from "react";
import { dohvatiResurse, dodajResurs, izmijeniResurs, obrisiResurs } from "../services/adminResursiApi.js";


export default function AdminResursi() {
    const [resursi, setResursi]=useState([]);
    const [ucitavanje, setUcitavanje]=useState(true);
    const [greska, setGreska]=useState("");
    //za dodaj resurs
    const [noviNaziv, setNoviNaziv]=useState("");
    const [novaKolicina, setNovaKolicina]=useState("");
    const [porukaDodavanja, setPorukaDodavanja]=useState(null);
    //za izmijeni
    const [uredivanje, setUredivanje]=useState(null);
    const [spremanje, setSpremanje]=useState(false);
    const [porukaRetka, setPorukaRetka]=useState(null);
    //za brisanje
    const [brisanjeId, setBrisanjeId]=useState(null);

    useEffect(() => {
    // PRIVREMENO – obrisati prije commita!
    setResursi([
        { id: 1, naziv: "Autobus (50 mjesta)", kolicina: 3 },
        { id: 2, naziv: "Kombi", kolicina: 5 },
        { id: 3, naziv: "Kajak", kolicina: 12 },
    ]);
    setUcitavanje(false);

    
        /*
        const controller=new AbortController();

        dohvatiResurse(controller.signal)
            .then((podaci) => { if (!controller.signal.aborted){
                setResursi(podaci);
            } })
            .catch((error) => { if (!controller.signal.aborted){
                setGreska(error.message);
            } })
            .finally(() => { if (!controller.signal.aborted){
                setUcitavanje(false);
            } });

        return () => controller.abort();
        */
    }, []);

    async function dodaj(event) {
        event.preventDefault();

        //provjeri unos
        const kolicina=Number(novaKolicina);
        if (noviNaziv.trim()==="" || !Number.isInteger(kolicina) || kolicina<0) {
            setPorukaDodavanja({tekst: "Unesite naziv i cijeli broj 0 ili veći.", uspjeh: false });
            return;
        }

        try{
            const novi=await dodajResurs({naziv: noviNaziv.trim(), kolicina: kolicina});
            setResursi((prethodni)=>[...prethodni, novi]);
            setNoviNaziv("");
            setNovaKolicina("");
            setPorukaDodavanja({tekst: "Resurs je dodan.", uspjeh: true});
        } catch (error) {
            setPorukaDodavanja({tekst: error.message, uspjeh: false});
        }
        
    }

    function zapocniUredivanje(r) {
        setUredivanje({id: r.id, naziv: r.naziv, kolicina: String(r.kolicina)});
        setPorukaRetka(null);        
    }

    function odustaniOdUredivanja(){
        setUredivanje(null);
        setPorukaRetka(null);
    }

    async function spremiIzmjenu(r) {
        const naziv=uredivanje.naziv.trim();
        const kolicina=Number(uredivanje.kolicina);
        if (naziv === "" || !Number.isInteger(kolicina) || kolicina < 0) {
            setPorukaRetka({ id: r.id, tekst: "Unesite naziv i cijeli broj 0 ili veći.", uspjeh: false });
            return;
        }

        setSpremanje(true);
        setPorukaRetka(null);

        try {
            const izmijenjen=await izmijeniResurs(r.id, {naziv: naziv, kolicina: kolicina});

            setResursi((prethodni) => prethodni.map((x) => (x.id === r.id ? izmijenjen : x)));
            setUredivanje(null);
            setPorukaRetka({ id: r.id, tekst: "Resurs je spremljen.", uspjeh: true });
        } catch (error) {
            setPorukaRetka({ id: r.id, tekst: error.message, uspjeh: false });
        } finally {
            setSpremanje(false);
        }
    }

    async function obrisi(r) {
        if (!window.confirm(`Sigurno obrisati "${r.naziv}"?`)) return;

        setBrisanjeId(r.id);
        setPorukaRetka(null);

        try {
            await obrisiResurs(r.id);
            setResursi((prethodni) => prethodni.filter((x) => x.id!==r.id));
        } catch (error) {
            setPorukaRetka({ id: r.id, tekst: error.message, uspjeh: false });
        } finally {
            setBrisanjeId(null);
        }
    }

    return (
        <section className="admin-korisnici">
            <p className="nadnaslov">ADMINISTRACIJA</p>
            <h1>Resursi</h1>

            {!ucitavanje && !greska && (
                <>
                    <form className="obrazac-resurs" onSubmit={dodaj}>
                        <label>
                            Naziv
                            <input type="text" value={noviNaziv} onChange={(e) => setNoviNaziv(e.target.value)} />
                        </label>
                        <label>
                            Količina
                            <input type="number" min="0" value={novaKolicina} onChange={(e) => setNovaKolicina(e.target.value)} />
                        </label>
                        <button type="submit" className="gumb-spremi-uloge">Dodaj</button>
                    </form>
                    {porukaDodavanja && (
                        <p className={porukaDodavanja.uspjeh ? "poruka-uspjeh" : "poruka-greska"} role="status">
                            {porukaDodavanja.tekst}
                        </p>
                    )}
                </>
            )}

            {ucitavanje ? (
                <p className="poruka">Učitavanje resursa...</p>
            ) : greska ? (
                <p className="poruka greska" role="alert">{greska}</p>
            ) : resursi.length === 0 ? (
                <p className="poruka">Još nema unesenih resursa.</p>
            ) : (
                <div className="tablica-omot">
                    <table className="tablica-korisnika tablica-resursa">
                        <thead>
                            <tr>
                                <th>Naziv</th>
                                <th>Količina</th>
                                <th><span className="vizualno-skriveno">Radnje</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {resursi.map((r) => (
                                <tr key={r.id}>
                                    <td>
                                        {uredivanje?.id===r.id ? (
                                            <input
                                                type="text"
                                                value={uredivanje.naziv}
                                                onChange={(e) => setUredivanje({ ...uredivanje, naziv: e.target.value})}
                                                disabled={spremanje}
                                            />
                                        ) : (
                                            r.naziv
                                        )}
                                    </td>

                                    <td>
                                        {uredivanje?.id===r.id ? (
                                            <input
                                                type="number"
                                                min="0"
                                                value={uredivanje.kolicina}
                                                onChange={(e) => setUredivanje({ ...uredivanje, kolicina: e.target.value})}
                                                disabled={spremanje}
                                            />
                                        ) : (
                                            r.kolicina
                                        )}
                                    </td>

                                    <td className="stupac-spremi">
                                        {uredivanje?.id === r.id ? (
                                            <>
                                                <button type="button" className="gumb-spremi-uloge" disabled={spremanje} onClick={()=>spremiIzmjenu(r)}>
                                                    {spremanje ? "Spremanje..." : "Spremi"}
                                                </button>
                                                <button type="button" className="gumb-sporedni" disabled={spremanje} onClick={odustaniOdUredivanja}>
                                                    Odustani
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                <button type="button" className="gumb-sporedni" disabled={uredivanje !== null} onClick={() => zapocniUredivanje(r)}>
                                                    Uredi
                                                </button>
                                                <button
                                                    type="button"
                                                    className="gumb-sporedni gumb-obrisi"
                                                    disabled={uredivanje !== null || brisanjeId !== null}
                                                    onClick={()=>obrisi(r)}
                                                >
                                                    {brisanjeId === r.id ? "Brisanje..." : "Obriši"}
                                                </button>
                                            </>
                                        )}
                                        {porukaRetka?.id === r.id && (
                                            <p className={porukaRetka.uspjeh ? "poruka-uspjeh" : "poruka-greska"} role="status">
                                                {porukaRetka.tekst}
                                            </p>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}