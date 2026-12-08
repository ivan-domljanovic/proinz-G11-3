import { useEffect, useState } from "react";
import { dohvatiKorisnike } from "../services/adminKorisniciApi.js";

export default function AdminKorisnici() {
    const [korisnici, setKorisnici]=useState([]);
    const [ucitavanje, setUcitavanje]=useState(true); 
    const [greska, setGreska]=useState("");


    useEffect(() => {
        const controller=new AbortController();
        dohvatiKorisnike(controller.signal)
            .then((podaci) => {
                if (!controller.signal.aborted){
                    setKorisnici(podaci);
                } 
            })
            .catch((error) => {
                if (!controller.signal.aborted){
                    setGreska(error.message);
                } 
            })
            .finally(() => {
                if (!controller.signal.aborted){
                    setUcitavanje(false);
                }
            });

        return () => controller.abort();
    }, []);

    return (
        <section className="admin-korisnici">
            <p className="nadnaslov">ADMINISTRACIJA</p>
            <h1>Korisnici i uloge</h1>

            {ucitavanje ? (
                <p className="poruka">Učitavanje korisnika...</p>
            ) : greska ? (
                <p className="poruka greska" role="alert">{greska}</p>
            ) : (
                <p>Broj korisnika: {korisnici.length}</p>
            )}
        </section>
    );
}