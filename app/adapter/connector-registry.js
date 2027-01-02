// T29 — Gemeinsames Registry-Interface für austauschbare Datenquellen.
// Connectoren kapseln ihre jeweilige API und liefern über lese() dieselbe
// Struktur zurück; die App-Logik bleibt von der Quelle unabhängig.

export function erstelleConnectorRegistry() {
  const connectoren = new Map();

  function registriere(connector) {
    if (!connector?.id || typeof connector.lese !== 'function') {
      throw new Error('Connector benötigt id und lese()-Funktion');
    }
    connectoren.set(connector.id, connector);
    return connector;
  }

  function hole(id) {
    return connectoren.get(id) ?? null;
  }

  function liste() {
    return [...connectoren.values()].map((connector) => ({
      id: connector.id,
      typ: connector.typ,
      titel: connector.titel ?? connector.id,
    }));
  }

  async function lese(id, anfrage = {}, kontext = {}) {
    const connector = hole(id);
    if (!connector) throw new Error(`Unbekannter Connector: ${id}`);
    return connector.lese(anfrage, kontext);
  }

  return { registriere, hole, liste, lese };
}
