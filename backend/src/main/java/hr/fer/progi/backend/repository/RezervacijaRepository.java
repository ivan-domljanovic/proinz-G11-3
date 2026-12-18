package hr.fer.progi.backend.repository;

import hr.fer.progi.backend.enums.Status;
import hr.fer.progi.backend.model.Korisnik;
import hr.fer.progi.backend.model.Rezervacija;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RezervacijaRepository extends JpaRepository<Rezervacija, Long> {

    List<Rezervacija> findByKorisnik(Korisnik korisnik);

    @Modifying
    @Query("UPDATE Rezervacija r SET r.status = 'POTVRDENO' WHERE r = :rezervacija")
    void potvrdi(Rezervacija rezervacija);

    @Query("""
        SELECT r FROM Rezervacija r
        WHERE r.status = 'ZAHTJEV' AND r.termin.id = :terminId
        ORDER BY r.vrijemeRezervacije ASC, r.id ASC
        """)
    List<Rezervacija> dohvatiZahtjeveZaTermin(@Param("terminId") Long terminId);

    @Query("""
        SELECT r FROM Rezervacija r
        WHERE (:izletId IS NULL OR r.termin.izlet.id = :izletId)
          AND (:terminId IS NULL OR r.termin.id = :terminId)
          AND (:status IS NULL OR r.status = :status)
        ORDER BY r.vrijemeRezervacije DESC
        """)
    List<Rezervacija> pretrazi(
            @Param("izletId") Long izletId,
            @Param("terminId") Long terminId,
            @Param("status") Status status);
}
