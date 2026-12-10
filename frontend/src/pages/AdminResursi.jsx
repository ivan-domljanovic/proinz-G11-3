import { useEffect, useState } from "react";
import { dohvatiResurse, dodajResurs } from "../services/adminResursiApi.js";


export default function AdminResursi() {
    const [resursi, setResursi]=useState([]);
    const [ucitavanje, setUcitavanje]=useState(true);
    const [greska, setGreska]=useState("");

    const [noviNaziv, setNoviNaziv]=useState("");
    const [novaKolicina, setNovaKolicina]=useState("");
    const [porukaDodavanja, setPorukaDodavanja]=useState(null);

    useEffect(() => {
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
                    <table className="tablica-korisnika">
                        <thead>
                            <tr>
                                <th>Naziv</th>
                                <th>Količina</th>
                            </tr>
                        </thead>
                        <tbody>
                            {resursi.map((r) => (
                                <tr key={r.id}>
                                    <td>{r.naziv}</td>
                                    <td>{r.kolicina}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}