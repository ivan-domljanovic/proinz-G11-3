package hr.fer.progi.backend.repository;

import hr.fer.progi.backend.dto.response.DodatnaUslugaStatistikaResponse;
import hr.fer.progi.backend.model.DodatnaUsluga;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DodatnaUslugaRepository extends JpaRepository<DodatnaUsluga, Long> {

    @Query("""
            SELECT new hr.fer.progi.backend.dto.response.DodatnaUslugaStatistikaResponse(
                du.naziv,
                du.cijena,
                CASE WHEN (SELECT COUNT(r2)
                           FROM Rezervacija r2
                           WHERE r2.status = 'REALIZIRANO') = 0
                     THEN 0.0
                     ELSE 100.0 * CAST(COUNT(DISTINCT r) AS DOUBLE) /
                          CAST((SELECT COUNT(r3)
                                FROM Rezervacija r3
                                WHERE r3.status = 'REALIZIRANO') AS DOUBLE)
                END,
                CAST(COALESCE(SUM(r.brojMjesta), 0) AS INTEGER),
                COALESCE(SUM(r.brojMjesta * du.cijena), 0.0)
            )
            FROM DodatnaUsluga du
            LEFT JOIN Rezervacija r
                ON r.status = 'REALIZIRANO'
                AND du MEMBER OF r.dodatneUsluge
            WHERE du = :dodatnaUsluga
            GROUP BY du.id, du.naziv, du.cijena
            """)
    DodatnaUslugaStatistikaResponse dohvatiStatistikuDodatneUsluge(DodatnaUsluga dodatnaUsluga);

    @Query("""
            SELECT new hr.fer.progi.backend.dto.response.DodatnaUslugaStatistikaResponse(
                du.naziv,
                du.cijena,
                CASE WHEN (SELECT COUNT(r2)
                           FROM Rezervacija r2
                           WHERE r2.status = 'REALIZIRANO') = 0
                     THEN 0.0
                     ELSE 100.0 * CAST(COUNT(DISTINCT r) AS DOUBLE) /
                          CAST((SELECT COUNT(r3)
                                FROM Rezervacija r3
                                WHERE r3.status = 'REALIZIRANO') AS DOUBLE)
                END,
                CAST(COALESCE(SUM(r.brojMjesta), 0) AS INTEGER),
                COALESCE(SUM(r.brojMjesta * du.cijena), 0.0)
            )
            FROM DodatnaUsluga du
            LEFT JOIN Rezervacija r
                ON r.status = 'REALIZIRANO'
                AND du MEMBER OF r.dodatneUsluge
            GROUP BY du.id, du.naziv, du.cijena
            ORDER BY COALESCE(SUM(r.brojMjesta), 0) DESC
            """)
    List<DodatnaUslugaStatistikaResponse> dohvatiStatistikuSvihDodatnihUslugaSortiranoPoPopularnostiSilazno();
}