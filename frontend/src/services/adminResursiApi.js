import { zahtjev } from "./adminIzletiApi.js";

//popis svih resursa
export function dohvatiResurse(signal) {
    return zahtjev("/api/resursi", { signal });
}

//dodaj novi resurs 
export function dodajResurs(podaci) {
    return zahtjev("/api/resursi", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(podaci),
    });
}

//mijenjanje postojeceg resursa
export function izmijeniResurs(id, podaci) {
    return zahtjev(`/api/resursi/${encodeURIComponent(id)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(podaci),
    });
}

//brisanje resursa
export function obrisiResurs(id) {
    return zahtjev(`/api/resursi/${encodeURIComponent(id)}`, { method: "DELETE" });
}