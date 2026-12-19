import { zahtjev } from "./adminIzletiApi";
const API_URL = import.meta.env.VITE_API_URL ?? "";

//vraća popis korisnika
export function dohvatiKorisnike(signal){
    return zahtjev(`${API_URL}/api/admin/korisnici`, { signal });
}

export function spremiUloge(id, uloge){
    return zahtjev(`${API_URL}/api/admin/korisnici/${encodeURIComponent(id)}/uloge`,{
            method: "POST",
            headers: {
                "Content-Type":"application/json"
            },
            body: JSON.stringify({uloge})
        }
    )

}