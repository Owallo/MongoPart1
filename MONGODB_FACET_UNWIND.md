# MongoDB: $facet et $unwind

## $unwind

**Objectif**: Décomposer un tableau en plusieurs documents.

### Syntaxe
```javascript
{ $unwind: "$champ_array" }
```

### Exemple
Documents avant:
```javascript
{ _id: 1, produits: ["apple", "banana", "orange"] }
{ _id: 2, produits: ["grape"] }
```

Query:
```javascript
db.collection.aggregate([
  { $unwind: "$produits" }
])
```

Résultat:
```javascript
{ _id: 1, produits: "apple" }
{ _id: 1, produits: "banana" }
{ _id: 1, produits: "orange" }
{ _id: 2, produits: "grape" }
```

### Options utiles
```javascript
// Conserver les documents sans array
{ $unwind: { path: "$produits", preserveNullAndEmptyArrays: true } }

// Inclure l'index du tableau
{ $unwind: { path: "$produits", includeArrayIndex: "index" } }
```

---

## $facet

**Objectif**: Exécuter plusieurs pipelines parallèles sur les mêmes données en une seule requête.

### Syntaxe
```javascript
{
  $facet: {
    "nom_facette1": [ { $stage1 }, { $stage2 } ],
    "nom_facette2": [ { $stage1 }, { $stage2 } ]
  }
}
```

### Exemple
```javascript
db.transactions.aggregate([
  {
    $facet: {
      "fraudes": [
        { $match: { Fraud_Label: "Fraud" } },
        { $count: "total" }
      ],
      "normales": [
        { $match: { Fraud_Label: "Normal" } },
        { $count: "total" }
      ],
      "top_montants": [
        { $sort: { "Transaction_Amount (in Million)": -1 } },
        { $limit: 5 }
      ]
    }
  }
])
```

Résultat:
```javascript
{
  fraudes: [ { total: 2423 } ],
  normales: [ { total: 47577 } ],
  top_montants: [
    { _id: ..., "Transaction_Amount (in Million)": 9 },
    ...
  ]
}
```

---

## Cas d'usage combinés

### $unwind + $facet
```javascript
db.collection.aggregate([
  { $unwind: "$tags" },
  {
    $facet: {
      "par_tag": [
        { $group: { _id: "$tags", count: { $sum: 1 } } }
      ],
      "top_10": [
        { $group: { _id: "$tags", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]
    }
  }
])
```

---

## Points clés

| Opérateur | Utilité | Exemple |
|-----------|---------|---------|
| **$unwind** | Décomposer arrays | Transformer [1,2,3] en 3 docs |
| **$facet** | Analyses parallèles | Compter fraudes ET normales en 1 requête |

**Avantage $facet**: Une seule scan de données pour plusieurs analyses au lieu de N requêtes.
