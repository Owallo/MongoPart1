# Fraud Detection Analysis – MongoDB

## 1. Prérequis

- MongoDB installé (version 6.x ou plus)
- MongoDB Compass (interface graphique optionnelle)
- Dataset `FraudShield_Banking_Data (2).csv` présent dans le dossier projet
- Node.js avec MongoDB driver pour exécuter les requêtes de queries.js

---

## 2. Import des données

Créer la base de données et importer les transactions avec mongoimport :

```bash
mongoimport --db=fraudshield_banking --collection=transactions --type=csv --headerline --file="FraudShield_Banking_Data (2).csv"
```

Vérifier que les données sont bien importées :

```javascript
use fraudshield_banking
db.transactions.countDocuments()  // Doit retourner 50 000 documents
```

**Important :** Les colonnes booléennes du CSV (Yes/No) seront importées en tant que strings. Pour les convertir en booléens, exécutez :

```javascript
db.transactions.updateMany(
  {},
  [
    {
      $set: {
        Is_International_Transaction: { $eq: ["$Is_International_Transaction", "Yes"] },
        Is_New_Merchant: { $eq: ["$Is_New_Merchant", "Yes"] },
        Unusual_Time_Transaction: { $eq: ["$Unusual_Time_Transaction", "Yes"] }
      }
    }
  ]
)
```

---

## 3. Création des index

Créer les index utilisés pour optimiser les requêtes :

```javascript
// Index simple sur le champ Fraud_Label (24x plus rapide)
db.transactions.createIndex({ Fraud_Label: 1 })

// Index composé ESR : Equality, Sort, Range
db.transactions.createIndex({
  Customer_ID: 1,
  Transaction_Date: -1,
  "Transaction_Amount (in Million)": 1
})

// Index sur localisation et catégorie de marchand
db.transactions.createIndex({
  Transaction_Location: 1,
  Merchant_Category: 1
})

// Index partiel sur fraudes internationales
db.transactions.createIndex(
  { Fraud_Label: 1, "Transaction_Amount (in Million)": 1 },
  {
    partialFilterExpression: {
      Fraud_Label: "Fraud",
      "Transaction_Amount (in Million)": { $gt: 1 }
    }
  }
)

// Index sparse sur historique de fraude
db.transactions.createIndex(
  { Previous_Fraud_Count: 1 },
  { sparse: true }
)
```

---

## 4. Création des vues

Créer une vue publique avec données anonymisées (sans IP, Device et localisation du domicile) :

```javascript
db.createView(
  "public_transactions",
  "transactions",
  [
    {
      $project: {
        IP_Address: 0,
        Device_ID: 0,
        Customer_Home_Location: 0
      }
    }
  ]
)
```

Vérifier la vue :

```javascript
db.public_transactions.findOne()
```

---

## 5. Génération de la vue matérialisée

Créer les statistiques journalières (daily_fraud_stats) pour le dashboard temps réel :

```javascript
db.transactions.aggregate([
  {
    $group: {
      _id: { date: "$Transaction_Date", merchant_type: "$Merchant_Category" },
      nb_transac: { $sum: 1 },
      nb_fraude: { $sum: { $cond: { if: { $eq: ["$Fraud_Label", "Fraud"] }, then: 1, else: 0 } } },
      montant_fraude: {
        $sum: {
          $cond: {
            if: { $eq: ["$Fraud_Label", "Fraud"] },
            then: "$Transaction_Amount (in Million)",
            else: 0
          }
        }
      }
    }
  },
  {
    $sort: { "_id.date": 1, nb_fraude: -1 }
  },
  {
    $group: {
      _id: "$_id.date",
      nb_transac_total: { $sum: "$nb_transac" },
      nb_fraude_total: { $sum: "$nb_fraude" },
      montant_fraude_total: { $sum: "$montant_fraude" },
      type_merchant: { $push: "$_id.merchant_type" }
    }
  },
  {
    $project: {
      _id: 0,
      Date: "$_id",
      nb_transac_total: 1,
      nb_fraude_total: 1,
      montant_fraude_total: 1,
      taux_fraude: {
        $cond: {
          if: { $eq: ["$nb_transac_total", 0] },
          then: "Aucune Transaction",
          else: { $multiply: [{ $divide: ["$nb_fraude_total", "$nb_transac_total"] }, 100] }
        }
      },
      top_3_merchants: { $slice: ["$type_merchant", 3] }
    }
  },
  {
    $out: "daily_fraud_stats"
  }
])
```

Vérifier la collection créée :

```javascript
db.daily_fraud_stats.findOne()
```

---

## 6. Exécution des requêtes d'analyse

Les requêtes principales sont disponibles dans `queries.js`. Votre fichier contient les analyses suivantes :

**Exemple de requête :** Fraudes par client

```javascript
db.transactions.aggregate([
  {
    $match: { Fraud_Label: "Fraud" }
  },
  {
    $group: {
      _id: "$Customer_ID",
      nb_fraudes: { $sum: 1 }
    }
  },
  {
    $sort: { nb_fraudes: -1 }
  }
])
```

Consultez `queries.js` pour voir toutes les requêtes effectuées (Q1 à Q5).

---

## 7. Dashboard Temps Réel

Les métriques du dashboard sont calculées avec les requêtes suivantes :

**Fraudes dernières 24h :**

```javascript
db.transactions.countDocuments({
  Fraud_Label: "Fraud",
  Transaction_Date: { $gte: new Date(new Date().setDate(new Date().getDate() - 1)) }
})
```

**Top 5 catégories de marchands à risque (cette semaine) :**

```javascript
db.transactions.aggregate([
  {
    $match: {
      Transaction_Date: { $gte: new Date(new Date().setDate(new Date().getDate() - 7)) }
    }
  },
  {
    $group: {
      _id: "$Merchant_Category",
      nb_fraude: { $sum: { $cond: { if: { $eq: ["$Fraud_Label", "Fraud"] }, then: 1, else: 0 } } },
      nb_total: { $sum: 1 }
    }
  },
  {
    $project: {
      _id: 1,
      taux_fraude: { $multiply: [{ $divide: ["$nb_fraude", "$nb_total"] }, 100] }
    }
  },
  { $sort: { taux_fraude: -1 } },
  { $limit: 5 }
])
```

**Clients à risque critique :**

```javascript
db.transactions.aggregate([
  {
    $match: {
      $or: [
        { Previous_Fraud_Count: { $gte: 2 } },
        { Unusual_Time_Transaction: true, Distance_From_Home: { $gt: 100 } }
      ]
    }
  },
  {
    $group: {
      _id: "$Customer_ID",
      score_risque: { $sum: { $cond: { if: { $eq: ["$Fraud_Label", "Fraud"] }, then: 1, else: 0 } } },
      transactions_recentes: { $sum: 1 }
    }
  },
  { $match: { score_risque: { $gte: 1 } } },
  { $sort: { score_risque: -1 } },
  { $limit: 10 }
])
```

**Montant total des fraudes (aujourd'hui vs hier) :**

```javascript
db.transactions.aggregate([
  {
    $match: {
      Fraud_Label: "Fraud",
      Transaction_Date: {
        $gte: new Date(new Date().setDate(new Date().getDate() - 1))
      }
    }
  },
  {
    $group: {
      _id: { $dateToString: { format: "%Y-%m-%d", date: "$Transaction_Date" } },
      montant_total: { $sum: "$Transaction_Amount (in Million)" }
    }
  },
  { $sort: { _id: -1 } }
])
```

**Taux de fraude glissant (1h) :**

```javascript
db.transactions.aggregate([
  {
    $match: {
      Transaction_Date: {
        $gte: new Date(new Date().getTime() - 60 * 60 * 1000)
      }
    }
  },
  {
    $group: {
      _id: null,
      nb_fraude: { $sum: { $cond: { if: { $eq: ["$Fraud_Label", "Fraud"] }, then: 1, else: 0 } } },
      nb_total: { $sum: 1 }
    }
  },
  {
    $project: {
      _id: 0,
      taux_fraude_1h: { $multiply: [{ $divide: ["$nb_fraude", "$nb_total"] }, 100] }
    }
  }
])
```

---

## 8. Reproduction des résultats

Pour reproduire entièrement l'analyse :

1. **Importer les données** avec mongoimport (étape 2)
2. **Convertir les booléens** (Yes/No → true/false)
3. **Créer les index** (étape 3)
4. **Créer les vues** (étape 4)
5. **Générer la vue matérialisée** daily_fraud_stats (étape 5)
6. **Exécuter les requêtes d'analyse** depuis queries.js (étape 6)
7. **Générer le dashboard** temps réel (étape 7)

Tous les résultats devraient correspondre aux résultats présentés dans le rapport `Rapport Mongo TP1.pdf`.

---

## 9. Dossier Screenshots

Le dossier `/Screenshots` contient les différents résultats des questions où devaient être utilisés `.explain('executionStats')` pour analyser les performances des requêtes.

Consultez ces captures pour voir :
- L'impact des index sur les performances
- Le passage de COLLSCAN à IXSCAN
- Les statistiques d'exécution (temps, documents examinés, etc.)

---

## 10. Résultats - Les 5 Insights Majeurs

Suite à l'analyse des données, voici les découvertes principales :

**1. Presque 1 transaction frauduleuse sur 20** (4.85%)
2,423 fraudes sur 50,000 transactions. Ce taux justifie une vigilance continue.

**2. Les fraudeurs opèrent tard le soir**
Le pic des fraudes se produit à 21h. Entre 21h et 2h du matin, c'est la période d'activité maximale.

**3. Nouveau marchand + transaction internationale = combo dangereuse**
Ces deux critères combinés augmentent le risque de fraude de 32% (6.38% vs 4.85% en moyenne).

**4. Transactions à distance = plus risquées**
Sur 20,000 transactions effectuées à plus de 100 km du domicile, 1,231 étaient frauduleuses (5.9% de taux).

**5. Montants élevés + carte crédit + historique = dangereux**
173 fraudes parmi 2,667 transactions combinant ces critères (6.49% de risque).

---

## 11. Structure des fichiers

```
MongoPart1/
├── FraudShield_Banking_Data (2).csv    # Dataset source (50 000 transactions)
├── queries.js                            # Toutes les requêtes MongoDB (Q1 à Q5)
├── MONGODB_FACET_UNWIND.md              # Documentation opérateurs MongoDB
├── Rapport Mongo TP1.pdf                # Rapport d'analyse final
├── Screenshots/                         # Captures d'écran des résultats
│   └── (résultats de .explain('executionStats'))
└── README.md                            # Ce fichier
```

---

## 12. Recommandations

**Techniques :**
- Utiliser les 5 index proposés pour optimiser les requêtes (24x d'amélioration sur Fraud_Label)
- Créer des vues matérialisées pour les requêtes fréquentes
- Archiver les transactions > 6 mois dans une collection séparée

**Business :**
- Implémenter un système de scoring multi-critères combinant les 5 facteurs clés
- Utiliser des confirmations progressives (SMS/email) plutôt que des blocages binaires
- Adapter les seuils d'alerte selon le profil client

**Opérationnel :**
- Alertes en temps réel pour transactions > 5M en carte crédit par client à risque
- Flagging des transactions avec nouveau marchand international
- Surveillance accrue entre 21h-2h du matin
- Investigation immédiate si plus de 10 transactions en une journée avec signaux suspects

---

**Contexte du TP :**
Niveau : Bac+3 | Durée : 4-6h | Prérequis : MongoDB Jour 1 & 2
