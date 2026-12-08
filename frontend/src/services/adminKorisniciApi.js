import { zahtjev } from "./adminIzletiApi";

//vraća popis korisnika
export function dohvatiKorisnike(signal){
    return zahtjev("/api/admin/korisnici", { signal });
}

export function spremiUloge(id, uloge){
    return zahtjev(`/api/admin/korisnici/${encodeURIComponent(id)}/uloge`,{
            method: "POST",
            headers: {
                "Content-Type":"application/json"
            },
            body: JSON.stringify({uloge})
        }
    )

}