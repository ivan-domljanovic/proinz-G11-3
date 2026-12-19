import { useEffect, useState } from "react";
import { dohvatiRecenzijeIzleta } from "../services/izletiApi.js";

export default function RecenzijeIzleta({ izletId }) {
    const [recenzije, setRecenzije]=useState([]);
    const [ucitavanje, setUcitavanje]=useState(true);
    const [greska, setGreska]=useState("");

    const [prikaziSve, setPrikaziSve]=useState(false);

    useEffect(() => {
        const controller=new AbortController();

        dohvatiRecenzijeIzleta(izletId, controller.signal)
            .then((podaci) => {if (!controller.signal.aborted) setRecenzije(podaci)})
            .catch((error) => {if (!controller.signal.aborted) setGreska(error.message)})
            .finally(() => {if (!controller.signal.aborted) setUcitavanje(false)});

        return () => controller.abort();
    }, [izletId]);


    const brojnik=recenzije.reduce((zbroj, r)=> zbroj+r.ocjena, 0);
    const prosjek=recenzije.length>0 ? (brojnik/recenzije.length) : 0;

    const prikazane=prikaziSve ? recenzije : recenzije.slice(0, 6);

    return (
        <section className="detalji-blok recenzije" id="recenzije">
            <h3>Recenzije</h3>

            {ucitavanje ? (
                <p>Učitavanje recenzija...</p>
            ) : greska ? (
                <p className="poruka-greska" role="alert">{greska}</p>
            ) : recenzije.length === 0 ? (
                <p>Ovaj izlet još nema recenzija.</p>
            ) : (
                <>
                    <div className="recenzije-sazetak">
                        <Zvjezdice ocjena={prosjek} velicina="velika" />
                        <p>
                            <strong>{prosjek.toFixed(1).replace(".", ",")}</strong> ({(recenzije.length)})
                        </p>
                    </div>  
                <ul className="recenzije-popis">
                    {prikazane.map((r) => (
                        <li className="recenzija-kartica" key={r.id}>
                            <div className="recenzija-autor">
                                <span className="recenzija-avatar" aria-hidden="true">
                                    {(r.autor?.ime ?? "?").charAt(0)}
                                </span>
                                <div>
                                    <p className="recenzija-ime">{(r.autor?.ime ?? "Anonimni korisnik")}</p>
                                    <p className="recenzija-datum">{new Date(r.datumZadnjeIzmjene).toLocaleDateString("hr-HR")}</p>
                                </div>
                            </div>
                            <Zvjezdice ocjena={r.ocjena} />
                            <p className="recenzija-komentar">{r.komentar}</p>
                        </li>
                    ))}
                </ul>

                {recenzije.length>6 && !prikaziSve && (
                    <button type="button" className="gumb-sporedni" onClick={() => setPrikaziSve(true)}>
                        Prikaži sve recenzije ({recenzije.length})
                    </button>
                )}

                </>
            )}
        </section>
    );
}

function Zvjezdice(props){
    const ocjena=props.ocjena;
    const velicina=props.velicina ?? "mala";
    const pune=Math.round(ocjena);

    return (
        <span className={`zvjezdice zvjezdice-${velicina}`} aria-label={`Ocjena ${ocjena.toFixed(1)} od 5`}>
            {[1, 2, 3, 4, 5].map((broj) => (
                <span key={broj} aria-hidden="true" className={broj<=pune ? "puna" : "prazna"}>★</span>
            ))}
        </span>
    );

}