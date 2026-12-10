import { useEffect, useState } from "react";
import { dohvatiResurse } from "../services/adminResursiApi.js";

export default function AdminResursi() {
    const [resursi, setResursi]=useState([]);
    const [ucitavanje, setUcitavanje]=useState(true);
    const [greska, setGreska]=useState("");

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


    return (
        <section className="admin-korisnici">
            <p className="nadnaslov">ADMINISTRACIJA</p>
            <h1>Resursi</h1>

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