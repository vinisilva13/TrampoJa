SELECT v.id, v.titulo, v.categoria, v.bairro, v.data,
       ROUND(v.valor / 100.0, 2) AS diaria_reais, v.vagas,
       c.empresa
FROM vagas AS v
JOIN contas AS c ON c.id = v.empresa_id
WHERE v.titulo = 'Auxiliar de eventos - Cena 7'
ORDER BY v.id DESC
LIMIT 5;
