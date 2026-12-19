package hr.fer.progi.backend.repository;

import hr.fer.progi.backend.dto.response.TerminStatistikaResponse;
import hr.fer.progi.backend.enums.Status;
import hr.fer.progi.backend.model.Termin;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface TerminRepository extends JpaRepository<Termin, Long> {
    @Query("SELECT t.kapacitet - (SELECT COALESCE(SUM(r.brojMjesta), 0) FROM Rezervacija r WHERE r.termin = :termin AND r.status != 'OTKAZANO' AND r.status != 'ZAHTJEV') FROM Termin t WHERE t = :termin")
    Integer getNumberOfAvailableSpots(Termin termin);

    List<Termin> findAllByIzlet_IdAndObrisanFalse(Long izletId);

    @Query("""
            SELECT DISTINCT t FROM Termin t
            JOIN t.vodici v
            WHERE v.id IN :vodicIds
              AND (:terminId IS NULL OR t.id <> :terminId)
              AND t.datumVrijeme < :kraj
              AND t.trajanjeMinuta > 0
              AND t.obrisan = false
            """)
    List<Termin> pronadiTermineVodicaPrijeKraja(
            Collection<Long> vodicIds, Long terminId, LocalDateTime kraj);

    @Query("""
            SELECT t FROM Termin t
            JOIN FETCH t.izlet i
            WHERE t.obrisan = false
                AND i.obrisan = false
                AND (CAST(:lokacija AS String) IS NULL
                OR LOWER(i.lokacija) LIKE
                   LOWER(CONCAT('%', CAST(:lokacija AS String), '%')))
              AND (:kategorija IS NULL OR i.kategorijaAktivnosti = :kategorija)
              AND t.datumVrijeme >= :od
              AND t.datumVrijeme < :doIskljucivo
              AND t.trajanjeMinuta >= :trajanjeOd
              AND t.trajanjeMinuta <= :trajanjeDo
              AND t.cijena >= :cijenaOd
              AND t.cijena <= :cijenaDo
              AND t.kapacitet - (
                  SELECT COALESCE(SUM(r.brojMjesta), 0)
                  FROM Rezervacija r
                  WHERE r.termin = t
                    AND r.status <> :otkazano
                    AND r.status <> Status.ZAHTJEV
              ) >= :brojOsoba
            ORDER BY t.datumVrijeme, t.id
            """)
    List<Termin> pretrazi(
            @Param("lokacija") String lokacija,
            @Param("kategorija") String kategorija,
            @Param("od") LocalDateTime od,
            @Param("doIskljucivo") LocalDateTime doIskljucivo,
            @Param("trajanjeOd") Integer trajanjeOd,
            @Param("trajanjeDo") Integer trajanjeDo,
            @Param("cijenaOd") Double cijenaOd,
            @Param("cijenaDo") Double cijenaDo,
            @Param("brojOsoba") Integer brojOsoba,
            @Param("otkazano") Status otkazano);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM Termin t WHERE t.id = :id AND t.obrisan = false")
    Optional<Termin> findByIdForUpdate(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT t FROM Termin t
            WHERE t.id = (SELECT r.termin.id FROM Rezervacija r WHERE r.id = :rezervacijaId)
            """)
    Optional<Termin> findByRezervacijaIdForUpdate(@Param("rezervacijaId") Long rezervacijaId);

    @Query("""
            SELECT new hr.fer.progi.backend.dto.response.TerminStatistikaResponse(
                t.izlet.naziv,
                CAST(SUM(CASE WHEN r.status = 'REALIZIRANO' THEN 1 ELSE 0 END) AS INTEGER),
                CAST(SUM(CASE WHEN r.status = 'OTKAZANO' THEN 1 ELSE 0 END) AS INTEGER),
                (SELECT AVG(ri.ocjena)
                 FROM RecenzijaIzleta ri
                 WHERE ri.rezervacija.termin = t),
                (SELECT AVG(rv.ocjena)
                 FROM RecenzijaVodica rv
                 WHERE rv.rezervacija.termin = t),
                CASE WHEN t.kapacitet = 0
                     THEN 0.0
                     ELSE CAST(SUM(CASE WHEN r.status = 'REALIZIRANO'
                                        THEN r.brojMjesta
                                        ELSE 0
                                   END) AS DOUBLE) / CAST(t.kapacitet AS DOUBLE)
                END,
                COALESCE(SUM(CASE WHEN r.status = 'REALIZIRANO'
                                  THEN r.brojMjesta * t.cijena
                                  ELSE 0.0
                             END), 0.0)
            )
            FROM Termin t
            LEFT JOIN t.rezervacije r
            WHERE t = :termin
            GROUP BY t.id, t.izlet.naziv, t.kapacitet
            """)
    TerminStatistikaResponse dohvatiStatistikuTermina(@Param("termin") Termin termin);

    @Query("""
            SELECT new hr.fer.progi.backend.dto.response.TerminStatistikaResponse(
                t.izlet.naziv,
                CAST(SUM(CASE WHEN r.status = 'REALIZIRANO' THEN 1 ELSE 0 END) AS INTEGER),
                CAST(SUM(CASE WHEN r.status = 'OTKAZANO' THEN 1 ELSE 0 END) AS INTEGER),
                (SELECT AVG(ri.ocjena)
                 FROM RecenzijaIzleta ri
                 WHERE ri.rezervacija.termin = t),
                (SELECT AVG(rv.ocjena)
                 FROM RecenzijaVodica rv
                 WHERE rv.rezervacija.termin = t),
                CASE WHEN t.kapacitet = 0
                     THEN 0.0
                     ELSE CAST(SUM(CASE WHEN r.status = 'REALIZIRANO'
                                        THEN r.brojMjesta
                                        ELSE 0
                                   END) AS DOUBLE) / CAST(t.kapacitet AS DOUBLE)
                END,
                COALESCE(SUM(CASE WHEN r.status = 'REALIZIRANO'
                                  THEN r.brojMjesta * t.cijena
                                  ELSE 0.0
                             END), 0.0)
            )
            FROM Termin t
            LEFT JOIN t.rezervacije r
            GROUP BY t.id, t.izlet.naziv, t.kapacitet
            ORDER BY SUM(CASE WHEN r.status = 'REALIZIRANO'
                              THEN r.brojMjesta
                              ELSE 0
                         END) DESC
            """)
    List<TerminStatistikaResponse> dohvatiStatistikuSvihTerminaSortiranoPoPopularnostiSilazno();

    List<Termin> findAllByObrisanFalse();

    List<Termin> findAllByIzlet_Organizator_IdAndObrisanFalse(Long organizatorId);

    Optional<Termin> findByIdAndObrisanFalse(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT t FROM Termin t
        WHERE t.izlet.id = :izletId
        AND t.obrisan = false
        ORDER BY t.id
        """)
    List<Termin> findAllByIzletIdForUpdate(@Param("izletId") Long izletId);
}

