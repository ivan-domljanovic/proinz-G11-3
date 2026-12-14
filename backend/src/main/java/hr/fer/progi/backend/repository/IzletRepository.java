package hr.fer.progi.backend.repository;

import hr.fer.progi.backend.dto.response.IzletStatistikaResponse;
import hr.fer.progi.backend.model.Izlet;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface IzletRepository extends JpaRepository<Izlet, Long> {

    @Query("""
            SELECT new hr.fer.progi.backend.dto.response.IzletStatistikaResponse(
                i.naziv,
                i.kategorijaAktivnosti,
                i.lokacija,
                (SELECT AVG(ri.ocjena)
                 FROM RecenzijaIzleta ri
                 WHERE ri.rezervacija.termin.izlet = i),
                CAST(SUM(CASE WHEN r.status = 'REALIZIRANO' THEN 1 ELSE 0 END) AS INTEGER),
                CAST(SUM(CASE WHEN r.status = 'OTKAZANO' THEN 1 ELSE 0 END) AS INTEGER),
                CASE WHEN (SELECT COALESCE(SUM(t2.kapacitet), 0)
                           FROM Termin t2
                           WHERE t2.izlet = i) = 0
                     THEN 0.0
                     ELSE CAST(SUM(CASE WHEN r.status = 'REALIZIRANO'
                                        THEN r.brojMjesta
                                        ELSE 0
                                   END) AS DOUBLE) /
                          CAST((SELECT SUM(t3.kapacitet)
                                FROM Termin t3
                                WHERE t3.izlet = i) AS DOUBLE)
                END,
                COALESCE(SUM(CASE WHEN r.status = 'REALIZIRANO'
                                  THEN r.brojMjesta * r.termin.cijena
                                  ELSE 0.0
                             END), 0.0)
            )
            FROM Izlet i
            LEFT JOIN Rezervacija r
                ON r.termin.izlet = i
            WHERE i = :izlet
            GROUP BY i.id, i.naziv, i.kategorijaAktivnosti, i.lokacija
            """)
    IzletStatistikaResponse dohvatiStatistikuIzleta(Izlet izlet);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM Izlet i WHERE i.id = :id AND i.obrisan = false")
    Optional<Izlet> findByIdForUpdate(@Param("id") Long id);

    @Query("""
            SELECT new hr.fer.progi.backend.dto.response.IzletStatistikaResponse(
                i.naziv,
                i.kategorijaAktivnosti,
                i.lokacija,
                (SELECT AVG(ri.ocjena)
                 FROM RecenzijaIzleta ri
                 WHERE ri.rezervacija.termin.izlet = i),
                CAST(SUM(CASE WHEN r.status = 'REALIZIRANO' THEN 1 ELSE 0 END) AS INTEGER),
                CAST(SUM(CASE WHEN r.status = 'OTKAZANO' THEN 1 ELSE 0 END) AS INTEGER),
                CASE WHEN (SELECT COALESCE(SUM(t2.kapacitet), 0)
                           FROM Termin t2
                           WHERE t2.izlet = i) = 0
                     THEN 0.0
                     ELSE CAST(SUM(CASE WHEN r.status = 'REALIZIRANO'
                                        THEN r.brojMjesta
                                        ELSE 0
                                   END) AS DOUBLE) /
                          CAST((SELECT SUM(t3.kapacitet)
                                FROM Termin t3
                                WHERE t3.izlet = i) AS DOUBLE)
                END,
                COALESCE(SUM(CASE WHEN r.status = 'REALIZIRANO'
                                  THEN r.brojMjesta * r.termin.cijena
                                  ELSE 0.0
                             END), 0.0)
            )
            FROM Izlet i
            LEFT JOIN Rezervacija r
                ON r.termin.izlet = i
            GROUP BY i.id, i.naziv, i.kategorijaAktivnosti, i.lokacija
            ORDER BY SUM(CASE WHEN r.status = 'REALIZIRANO'
                              THEN r.brojMjesta
                              ELSE 0
                         END) DESC
            """)
    List<IzletStatistikaResponse> dohvatiStatistikuSvihIzletaSortiranoPoPopularnostiSilazno();

    List<Izlet> findAllByObrisanFalse();

    List<Izlet> findAllByOrganizator_IdAndObrisanFalse(Long organizatorId);

    Optional<Izlet> findByIdAndObrisanFalse(Long id);

    boolean existsByIdAndObrisanFalse(Long id);
}
