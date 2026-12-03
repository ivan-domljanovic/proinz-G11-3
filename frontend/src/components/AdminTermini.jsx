import {useEffect, useRef, useState} from "react";
import { dohvatiTermineZaUpravljanje, spremiTermin, obrisiTermin} from "../services/adminIzletiApi.js";
import {cijenaFormat, datumFormat} from "../utils/formatiranje"


const prazanTermin = {
    datumVrijeme: "",
    mjestoPolaska: "",
    cijena: "",
    kapacitet: "",
    trajanjeMinuta: "",
    potrebanBrojVodica:""
};

export default function AdminTermini({izletId}){
    const [termini, setTermini] = useState([]);
    const [obrazac, setObrazac] = useState({ ...prazanTermin });
    const [uredivaniId, setUredivaniId] = useState(null);
    const [otvorenObrazac, setOtvorenObrazac] = useState(false);
    const [ucitavanje, setUcitavanje] = useState(true);

    useEffect(()=>{
        const controller = new AbortController();
    })
}