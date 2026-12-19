package hr.fer.progi.backend.model;

import hr.fer.progi.backend.enums.Status;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Entity
@Table(name = "termini")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class Termin {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private LocalDateTime datumVrijeme;

    private Integer kapacitet;

    private String mjestoPolaska;

    private Double cijena;

    private Integer potrebanBrojVodica;

    private Integer trajanjeMinuta;

    @Column(nullable = false)
    private boolean obrisan = false;

    @ManyToOne
    @JoinColumn(name = "izlet_id", nullable = false)
    private Izlet izlet;

    @ManyToMany
    @JoinTable(
            name = "termin_vodic",
            joinColumns = @JoinColumn(name = "termin_id"),
            inverseJoinColumns = @JoinColumn(name = "vodic_id")
    )
    private Set<Korisnik> vodici;

    @OneToMany(mappedBy = "termin", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Rezervacija> rezervacije = new ArrayList<>();

    @OneToMany(mappedBy = "termin", cascade = CascadeType.ALL)
    private List<TerminResurs> resursi;

    public Termin(LocalDateTime datumVrijeme, Integer kapacitet, String mjestoPolaska,
                  Double cijena,
                  Integer potrebanBrojVodica, Integer trajanjeMinuta, Izlet izlet) {

        this.datumVrijeme = datumVrijeme;
        this.kapacitet = kapacitet;
        this.mjestoPolaska = mjestoPolaska;
        this.cijena = cijena;
        this.potrebanBrojVodica = potrebanBrojVodica;
        this.trajanjeMinuta = trajanjeMinuta;
        this.izlet = izlet;
    }

    public void obrisi() {
        this.obrisan = true;

        if (datumVrijeme.isAfter(LocalDateTime.now())) {
            for (var rezervacija : rezervacije) {
                if (rezervacija.getStatus() == Status.POTVRDENO
                        || rezervacija.getStatus() == Status.ZAHTJEV) {
                    rezervacija.setStatus(Status.OTKAZANO);
                }
            }
        }
    }
}
