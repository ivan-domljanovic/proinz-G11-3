import { useEffect, useState } from "react";
import { dohvatiRecenzijeIzleta } from "../services/izletiApi.js";

export default function RecenzijeIzleta({ izletId }) {
    const [recenzije, setRecenzije]=useState([]);
    const [ucitavanje, setUcitavanje]=useState(true);
    const [greska, setGreska]=useState("");

    useEffect(() => {
        const controller=new AbortController();

        dohvatiRecenzijeIzleta(izletId, controller.signal)
            .then((podaci) => {if (!controller.signal.aborted) setRecenzije(podaci)})
            .catch((error) => {if (!controller.signal.aborted) setGreska(error.message)})
            .finally(() => {if (!controller.signal.aborted) setUcitavanje(false)});

        return () => controller.abort();
    }, [izletId]);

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
                <p>Broj recenzija: {recenzije.length}</p>
            )}
        </section>
    );
}