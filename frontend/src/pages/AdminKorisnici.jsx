import { useEffect, useState } from "react";
import { dohvatiKorisnike, spremiUloge } from "../services/adminKorisniciApi.js";

// ⚠️ PRIVREMENO ZA TEST – OBRISATI PRIJE COMMITA
// const lazniKorisnici = [
//     { id: 1, ime: "Lucija", email: "lucija@primjer.hr", uloge: ["KORISNIK", "ADMINISTRATOR"] },
//     { id: 2, ime: "Mate", email: "mate@primjer.hr", uloge: ["KORISNIK", "VODIC"] },
//     { id: 3, ime: "Deni", email: "deni@primjer.hr", uloge: ["KORISNIK"] },
//     { id: 4, ime: null, email: "anonimni@test.com", uloge: ["KORISNIK", "ORGANIZATOR"] },
// ];
export default function AdminKorisnici() {
    const [korisnici, setKorisnici]=useState([]);
    const [ucitavanje, setUcitavanje]=useState(true); 
    const [greska, setGreska]=useState("");

    const [spremanjeID, setSpremanjeID]=useState(null);
    const [poruka, setPoruka]=useState(null);

    const [pretraga, setPretraga]=useState("");

    useEffect(() => {
                // ⚠️ PRIVREMENO ZA TEST – OBRISATI PRIJE COMMITA
        // setKorisnici(lazniKorisnici);
        // setUcitavanje(false);
        // return;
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
    }, [])


    //ukljuci/iskljuci jednu ulogu jednom korisniku
    function promijeniUlogu(korisnikId, uloga) {
        setKorisnici((prethodni) =>
            prethodni.map((k) => {
                if (k.id !== korisnikId){
                    return k;
                }

                const imaUlogu=k.uloge.includes(uloga);
                const noveUloge=imaUlogu ? k.uloge.filter((u) => u !== uloga) : [...k.uloge, uloga];                 
                return {...k, uloge: noveUloge };
            }),
        );
    }

    async function spremi(k){
        setSpremanjeID(k.id);
        setPoruka(null);

        try {
            const novi=await spremiUloge(k.id, k.uloge);
            setKorisnici((prethodni) => prethodni.map((x) => (x.id === k.id ? novi : x)));
            setPoruka({ id: k.id, tekst: "Uloge su spremljene.", uspjeh: true });
        } catch (error){
            setPoruka({id: k.id, tekst: error.message, uspjeh: false});
        } finally {
            setSpremanjeID(null);
        }

    }

    const prikazaniKorisnici=korisnici.filter((k)=> (k.ime ?? "").toLowerCase().includes(pretraga.toLowerCase())
                                                ||  (k.email ?? "").toLowerCase().includes(pretraga.toLowerCase()));


    return (
        <section className="admin-korisnici">
            <p className="nadnaslov">ADMINISTRACIJA</p>
            <h1>Korisnici i uloge</h1>

            {ucitavanje ? (
                <p className="poruka">Učitavanje korisnika...</p>
            ) : greska ? (
                <p className="poruka greska" role="alert">{greska}</p>
            ) : (
                <>
                    <input 
                        type="search"
                        className="pretraga-korisnika"
                        placeholder="Pretraži po imenu ili e-pošti"
                        value={pretraga}
                        onChange={(e)=>setPretraga(e.target.value)}
                    />

                <div className="tablica-omot">
                    <table className="tablica-korisnika">
                        <thead>
                            <tr>
                                <th>Ime</th>
                                <th>E-pošta</th>
                                <th>Vodič</th>
                                <th>Organizator</th>
                                <th>Administrator</th>
                                <th><span className="vizualno-skriveno">Spremanje</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {prikazaniKorisnici.map((k) => (
                                <tr key={k.id}>
                                    <td>{k.ime}</td>
                                    <td>{k.email}</td>
                                    <td><input type="checkbox" aria-label={`Vodič: ${k.ime}`} checked={k.uloge.includes("VODIC")} onChange={() => promijeniUlogu(k.id, "VODIC")} /></td>
                                    <td><input type="checkbox" aria-label={`Organizator: ${k.ime}`} checked={k.uloge.includes("ORGANIZATOR")} onChange={() => promijeniUlogu(k.id, "ORGANIZATOR")} /></td>
                                    <td><input type="checkbox" aria-label={`Administrator: ${k.ime}`} checked={k.uloge.includes("ADMINISTRATOR")} onChange={() => promijeniUlogu(k.id, "ADMINISTRATOR")} /></td>
                                    <td className="stupac-spremi">
                                        <button
                                            type="button"
                                            className="gumb-spremi-uloge"
                                            disabled={spremanjeID !== null}
                                            onClick={() => spremi(k)}
                                        >{spremanjeID === k.id ? "Spremanje..." : "Spremi"}</button>
                                        {poruka?.id === k.id && (
                                            <p className={poruka.uspjeh ? "poruka-uspjeh" : "poruka-greska"} role="status">
                                                {poruka.tekst}
                                            </p>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {prikazaniKorisnici.length===0 && (
                    <p className="poruka">Nijedan korisnik ne odgovara pretrazi.</p>
                )}
            </>
            )}
        </section>
    );
}
