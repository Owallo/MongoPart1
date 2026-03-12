// Q1.1.1 la commande utiliser pour creer la bddest : 
use fraudshield_banking
// Q1.1.2 pas de parametre necessaires car import via interface graphique de mongoDB
// Q1.1.3 la commande pour creer la collection est :
db.createCollection("transactions")
  // suite a l'importation des données 50k documents ont etais importe 
  (db.transactions.count())
// le type de donner de chaque champs est : 
_id: objectId
Transaction_ID: double
Customer_ID: double
'Transaction_Amount (in Million)': double
Transaction_Time: string
Transaction_Date: date
Transaction_Type: string
Merchant_ID: double
Merchant_Category: string
Transaction_Location: string
Customer_Home_Location: string
Distance_From_Home: double
Device_ID: double
IP_Address: string
Card_Type: string
'Account_Balance (in Million)': double
Daily_Transaction_Count: double
Weekly_Transaction_Count: double
'Avg_Transaction_Amount (in Million)': double
'Max_Transaction_Last_24h (in Million)': double
Is_International_Transaction: string
Is_New_Merchant: string
Failed_Transaction_Count: double
Unusual_Time_Transaction: string
Previous_Fraud_Count: double
Fraud_Label: string
// donc double, string, date et objectId sont les types de donner present dans la collection transactions
// Certains des champs numériques sont utilisé pour parler de l'heure de transactions (00h00), d'adresses IP (255.255.255.255), et des champs soit Yes soit No, 
// les string pour parler de l'heure de transactions pourrai devenir des Time adapté heure minutes, et les Yes ou No des booléan true ou false
// Q1.2.1 La commande pour afficher les 5 premiers documents de la collection transactions est :
db.transactions.find().limit(5)
// Q.1.2.2 pour passer les champs "yes"/"no" en boolean on peut utiliser la commande suivante :
db.transactions.updateMany(
  {},
  [
    {
      $set: {
        Is_International_Transaction: { $eq: ["$Is_International_Transaction", "Yes"] },
        Is_New_Merchant: { $eq: ["Is_New_Merchant", "Yes"] },
        Unusual_Time_Transaction: { $eq: ["Unusual_Time_Transaction", "Yes"] }
      }
    }
  ]
)

// Q2.1.1 le nombre total de transactions frauduleuses est :
db.transactions.countDocuments({ Fraud_Label: { $eq: 'Fraud' } })
// il y en as 2423
2423 / 50000 * 100
// le taux de transactions frauduleuses est de 4.85%

// Q2.1.2 la transaction la plus eleve est :
db.transactions.find().sort({ "Transaction_Amount (in Million)": -1 }).limit(1)
// la transaction la plus eleve est de 9millions, elle est pas frauduleuse :
{
  _id: ObjectId('69aed5ddf314c5d2d4146f24'),
    Transaction_ID: 902451,
      Customer_ID: 77250,
        'Transaction_Amount (in Million)': 9,
          Transaction_Time: '19:23',
            Transaction_Date: 2025-01 - 17T00:00:00.000Z,
              Transaction_Type: 'ATM',
                Merchant_ID: 27515,
                  Merchant_Category: 'ATM',
                    Transaction_Location: 'Singapore',
                      Customer_Home_Location: 'Lahore',
                        Distance_From_Home: 215,
                          Device_ID: 480487,
                            IP_Address: '140.98.205.212',
                              Card_Type: 'Credit',
                                'Account_Balance (in Million)': 4,
                                  Daily_Transaction_Count: 4,
                                    Weekly_Transaction_Count: 9,
                                      'Avg_Transaction_Amount (in Million)': 5,
                                        'Max_Transaction_Last_24h (in Million)': 8,
                                          Is_International_Transaction: true,
                                            Is_New_Merchant: true,
                                              Failed_Transaction_Count: 1,
                                                Unusual_Time_Transaction: false,
                                                  Previous_Fraud_Count: 1,
                                                    Fraud_Label: 'Normal'
}

// Q2.1.3 pour rechercher les 10 clients ayant effectuer le plus de transaction il faut :
db.transactions.aggregate([
  {
    $group: {
      _id: "$Customer_ID",
      totalTransactions: { $sum: 1 }
    }
  },
  { $sort: { totalTransactions: -1 } },
  { $limit: 10 }
])
// les 10 clients ayant effectuer le plus de transaction sont :
{ _id: null, totalTransactions: 10 }
{ _id: 10985, totalTransactions: 6 }
{ _id: 15303, totalTransactions: 6 }
{ _id: 88220, totalTransactions: 6 }
{ _id: 43223, totalTransactions: 6 }
{ _id: 63233, totalTransactions: 5 }
{ _id: 28195, totalTransactions: 5 }
{ _id: 51780, totalTransactions: 5 }
{ _id: 19203, totalTransactions: 5 }
{ _id: 42633, totalTransactions: 5 }

//Q2.2.1 pour rechercher les transactions qui ont un montant superieur a 5millions, transaction internationale, 
// effectuer avec une carte de credit et pour qui le compte a un historique de fraude il faut :
db.transactions.count({
  $and: [
    { 'Transaction_Amount (in Million)': { $gt: 5 } },
    { Is_International_Transaction: true },
    { Card_Type: 'Credit' },
    { Previous_Fraud_Count: { $gt: 0 } }
  ]
})

db.transactions.count({
  $and: [
    { 'Transaction_Amount (in Million)': { $gt: 5 } },
    { Is_International_Transaction: true },
    { Card_Type: 'Credit' },
    { Previous_Fraud_Count: { $gt: 0 } },
    { Fraud_Label: 'Fraud' }
  ]
})

// il y en a 2667 et 173 sont frauduleuse


// Q2.2.2 pour rechercher Les transactions effectuer a une huere inhabituelle (unusual time), a plus de 100km du domicile il faut :
db.transactions.count({
  $and: [
    { Unusual_Time_Transaction: true },
    { Distance_From_Home: { $gt: 100 } }
  ]
})
db.transactions.count({
  $and: [
    { Unusual_Time_Transaction: true },
    { Distance_From_Home: { $gt: 100 } },
    { Fraud_Label: 'Fraud' }
  ]
})
// il y en 20734 et 1231 sont frauduleuse

// Q2.2.3 pour rechercher les transactions dans la categorie "Electronics", "Jewelry", "Luxury Goods" il faut :
db.transactions.aggregate([
  { $match: { Merchant_Category: { $in: ["Electronics", "Clothing", "Restaurant"] } } },
  {
    $project: {
      Transaction_ID: 1,
      "Transaction_Amount (in Million)": 1,
      Merchant_Category: 1,
      Fraud_Label: 1,
      _id: 0
    }
  }
])

// Q2.3.1 pour corriger les erreurs datant du 15/01/2024 du client CUST0012345 il faut :
db.transactions.updateMany(
  {
    Customer_ID: "24239",
    Transaction_Dates: {
      $gte: new Date("2024-01-15T00:00:000Z"),
      $lt: new Date("2024-01-16T00:00:000Z")
    },
    Fraud_Label: "Fraud"
  },
  {
    $set: {
      Fraud_Label: "Normal"
    }
  }
)



// Q2.3.2 pour définir le niveau de risque (HIGH, MEDIUM, LOW) selon les critères :
db.transactions.updateMany(
  {
    $or: [
      { "Transaction_Amount (in Million)": { $gt: 10 } },
      { Previous_Fraud_Count: { $gt: 2 } },
      { Distance_From_Home: { $gt: 500 } }
    ]
  },
  { $set: { risk_level: "HIGH" } }
);

db.transactions.updateMany(
  {
    risk_level: { $exists: false },
    $or: [
      { "Transaction_Amount (in Million)": { $gt: 5 } },
      { Is_International_Transaction: true },
      { Failed_Transaction_Count: { $gt: 3 } }
    ]
  },
  { $set: { risk_level: "MEDIUM" } }
);

db.transactions.updateMany(
  { risk_level: { $exists: false } },
  { $set: { risk_level: "LOW" } }
);



// Q2.3.3 pour anonymiser les adresses IP des transactions de plus de 2 ans :
db.transactions.updateMany({
  Transaction_Date: new Date(new Date().setFullYear(new Date().getFullYear() - 2))
}, {
  $set: {
    IP_Address: 'ANONYMIZED'
  }
})

// Q2.4.1 pour archiver les transactions frauduleuses avec 2+ tentatives échouées puis les supprimer :
db.transactions.aggregate([
  { $match: { Fraud_Label: "Fraud", Failed_Transaction_Count: { $gte: 2 } } },
  { $out: "archive_transactions" }
]);

db.transactions.deleteMany({ Fraud_Label: "Fraud", Failed_Transaction_Count: { $gte: 2 } });


// Q3.1.1 Identifiez les heures de la journée (0-23h) où le nombre de fraudes est le plus élevé,
//  triés par ordre de nombre de fraudes décroissant :
db.transactions.aggregate([
  {
    $match: {
      Fraud_Label: 'Fraud'
    }
  }, {
    $group: {
      _id: { $substr: ["$Transaction_Time", 0, 2] },
      fraude: { $sum: 1 }
    }
  },
  {
    $sort: { fraude: -1 }
  }])
// Premier resultat : 
{
  _id: '21',
    fraude: 118
}

// Q3.1.2 Trouvez les clients qui ont effectue plus de 10 transactions en une seule journée et dont au moins une 
// transaction a ete frauduleuse, afficher ID et nombre total transactions :
db.transactions.aggregate([
  {
    $group: {
      _id: {
        id_client: "$Customer_ID",
        date: "$Transaction_Date"
      },
      nb_transaction: { $sum: 1 },
      nb_fraude: {
        $sum: {
          $cond: {
            if: { $eq: ["$Fraud_Label", 'Normal'] }, then: 1, else: 0
          }
        }
      }
    }
  },
  {
    $match: {
      nb_transaction: { $gt: 10 },
      nb_fraude: { $gte: 1 }
    }
  },
  {
    $project: {
      _id: 0,
      Customer_ID: "$_id.id_client",
      nb_transaction: 1
    }
  }
])

// Q3.2.1 identifiez les 5 localisations de transaction (transaction_location) avec le taux de fraude le plus elever, 
// pour chaque localisation affichez le nom de la localisation, le nombre total de transactions et le nombre de fraude :
db.transactions.aggregate([
  {
    $group: {
      _id: "$Transaction_Location",
      nb_transac: { $sum: 1 },
      nb_fraudes: { $sum: { $cond: { if: { $eq: ["$Fraud_Label", "Fraud"] }, then: 1, else: 0 } } }
    }
  },
  {
    $project: {
      _id: 0,
      Transaction_Location: "$_id",
      nb_transac: 1,
      nb_fraudes: 1,
      taux_fraude: {
        $multiply: [{
          $divide: ["$nb_fraudes", "$nb_transac"]
        },
          100
        ]
      }
    }
  },
  {
    $limit: 5
  },
  {
    $sort: {
      taux_fraude: -1
    }
  }
])

//  Q3.2.2 Trouvez toutes les transactions où la localisation de transaction est différente de la localisation du 
// domicile du client (Customer_Home_Location), avec une distance supérieure à 200 km, calculez le taux de fraude pour ces transactions "a distance" :
db.transactions.aggregate([
  {
    $match: {
      Transaction_Location: { $ne: "$Customer_Home_Location" },
      Distance_From_Home: { $gt: 200 }
    }
  }
])
// Calculez "à distance"
db.transactions.aggregate([
  {
    $match: {
      Transaction_Location: { $ne: "$Customer_Home_Location" },
      Distance_From_Home: { $gt: 200 }
    }
  },
  {
    $group: {
      _id: null,
      nb_transac: { $sum: 1 },
      nb_fraudes: { $sum: { $cond: { if: { $eq: ["$Fraud_Label", "Fraud"] }, then: 1, else: 0 } } }
    }
  },
  {
    $project: {
      _id: 0,
      nb_transac: 1,
      nb_fraudes: 1,
      taux_fraude: {
        $multiply: [{
          $divide: ["$nb_fraudes", "$nb_transac"]
        },
          100
        ]
      }
    }
  }
])

//3.3.1 Identifiez les 10 marchands (Merchant_ID) avec le montant total de transactions frauduleuses le plus élevé. 
db.transactions.aggregate([
  {
    $group: {
      _id: "$Merchant_ID",
      nb_fraudes: { $sum: { $cond: { if: { $eq: ["$Fraud_Label", "Fraud"] }, then: 1, else: 0 } } },
      montant_total_fraude: {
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
    $project: {
      _id: 1,
      nb_fraudes: 1,
      montant_total_fraude: 1,
      montant_moyen_fraude: {
        $cond: {
          if: { $eq: ["$nb_fraudes", 0] },
          then: 0,
          else: { $divide: ["$montant_total_fraude", "$nb_fraudes"] }
        }
      }
    }
  },
  {
    $sort: { nb_fraudes: -1 }
  },
  {
    $limit: 10
  }
])

// Q3.3.2 Trouvez les catégories de marchands (Merchant_Category) où les clients utilisent préférentiellement 
// des cartes de crédit vs des cartes de débit, Présentez les résultats avec le ratio crédit/débit pour chaque catégorie
db.transactions.aggregate([
  {
    $group: {
      _id: "$Merchant_Category",
      nb_credit: {
        $sum: {
          $cond: {
            if: { $eq: ["$Card_Type", "Credit"] },
            then: 1,
            else: 0
          }
        }
      },
      nb_debit: {
        $sum: {
          $cond: {
            if: { $eq: ["$Card_Type", "Debit"] },
            then: 1,
            else: 0
          }
        }
      }
    }
  },
  {
    $project: {
      _id: 1,
      nb_credit: 1,
      nb_debit: 1,
      ratio_credit_debit: {
        $cond: {
          if: { $eq: ["$nb_debit", 0] },
          then: "Infini",
          else: { $divide: ["$nb_credit", "$nb_debit"] }
        }
      }
    }
  }
])

// Q3.4.1 identifier le clients ou le montant transaction actuel depasse 300% leur montant moyen
// quel est le taux de fraude pour ces transactions "anormales" ?
db.transactions.aggregate([
  {
    $match: {
      $expr: {
        $gt: ['$Avg_Transaction_Amount (in Million)', { $multiply: ['$Transaction_Amount (in Million)', 3] }]
      }
    }
  },
  {
    $group: {
      _id: '$Customer_ID',
      nb_300x_transac: { $sum: 1 },
      nb_fraudes: { $sum: { $cond: { if: { $eq: ["$Fraud_Label", "Fraud"] }, then: 1, else: 0 } } }
    }
  },
  {
    $project: {
      _id: 1,
      nb_300x_transac: 1,
      nb_fraudes: 1,
      taux_fraude: {
        $multiply: [{
          $divide: ["$nb_fraudes", "$nb_300x_transac"]
        },
          100
        ]
      }
    }
  }
])
// pour calculer le taux de fraude pour ces transactions "anormales" on peut faire 
// une seconde agrégation pour calculer le taux de fraude global pour ces transactions "anormales" :
db.transactions.aggregate([
  {
    $match: {
      $expr: {
        $gt: ['$Avg_Transaction_Amount (in Million)', { $multiply: ['$Transaction_Amount (in Million)', 3] }]
      }
    }
  },
  {
    $group: {
      _id: 'null',
      nb_300x_transac: { $sum: 1 },
      nb_fraudes: { $sum: { $cond: { if: { $eq: ["$Fraud_Label", "Fraud"] }, then: 1, else: 0 } } }
    }
  },
  {
    $project: {
      _id: 1,
      nb_300x_transac: 1,
      nb_fraudes: 1,
      taux_fraude: {
        $multiply: [{
          $divide: ["$nb_fraudes", "$nb_300x_transac"]
        },
          100
        ]
      }
    }
  }
])
// le taux est de taux_fraude: 4.355635383924563%

// Q3.4.2 trouver les transaction ou le client a utiliser un nouveau marchand
// (Is_New_Merchant) ET où c'est une transaction internationale. Analysez si ces facteurs
// combinés sont des indicateurs forts de fraude.
db.transactions.aggregate([{
  $match: {
    Is_New_Merchant: true,
    Is_International_Transaction: true
  }
}, {
  $group: {
    _id: null,
    nb_transac: { $sum: 1 },
    nb_fraudes: { $sum: { $cond: { if: { $eq: ["$Fraud_Label", "Fraud"] }, then: 1, else: 0 } } }
  }
}, {
  $project: {
    _id: 0,
    nb_transac: 1,
    nb_fraudes: 1,
    taux_fraude: {
      $multiply: [{
        $divide: ["$nb_fraudes", "$nb_transac"]
      },
        100
      ]
    }
  }
}])
{
  nb_transac: 12598,
    nb_fraudes: 804,
      taux_fraude: 6.381965391331958
}
// le taux est de 6.38% ce n'est pas enorme 

// Q3.4.3 creer une requete qui identifie les transaction suspecteselon au moins 3 de ces criteres
// Montant > 2x la moyenne du client
// Transaction à heure inhabituelle
// Nouveau marchand
// Transaction internationale
// Distance du domicile > 100 km
// Plus de 5 transactions dans la journée
db.transactions.aggregate([
  {
    $match: {
      $expr: {
        $gte: [{
          $add: [
            { $cond: { if: { $gt: ['$Transaction_Amount (in Million)', { $multiply: ['$Avg_Transaction_Amount (in Million)', 2] }] }, then: 1, else: 0 } },
            { $cond: { if: { $eq: ["$Unusual_Time_Transaction", true] }, then: 1, else: 0 } },
            { $cond: { if: { $eq: ["$Is_New_Merchant", true] }, then: 1, else: 0 } },
            { $cond: { if: { $eq: ["$Is_International_Transaction", true] }, then: 1, else: 0 } },
            { $cond: { if: { $gt: ["$Distance_From_Home", 100] }, then: 1, else: 0 } },
            { $cond: { if: { $gt: ["$Daily_Transaction_Count", 10] }, then: 1, else: 0 } }
          ]
        }, 3]
      }
    }
  }
]
)


// Q4.1.1 Exécutez la requête suivante et analysez ses performances avec
// explain("executionStats") :
db.transactions.find({
  'Transaction_Amount (in Million)': { $gt: 5 },
  Fraud_Label: "Fraud",
  Is_International_Transaction: true
}).explain("executionStats")
// Notez les métriques suivantes :
// executionTimeMillis : 217
// totalDocsExamined : 50000
// nReturned : 679
// Le stage utilisé (COLLSCAN ou IXSCAN) : COLLSCAN

// Q4.1.2 test 3 requete random  de systeme de fraud avec un .explain("executionStats") et analyser les performances :
db.transactions.find({
  Merchant_Category: "Electronics",
  Fraud_Label: "Fraud"
}).explain("executionStats")
// executionTimeMillis : 281
// totalDocsExamined : 50000
// nReturned : 389
// Le stage utilisé (COLLSCAN ou IXSCAN) : COLLSCAN
db.transactions.find({
  Is_New_Merchant: true,
  Is_International_Transaction: true,
  Fraud_Label: "Fraud"
}).explain("executionStats")
// executionTimeMillis : 63
// totalDocsExamined : 50000
// nReturned : 804
// Le stage utilisé (COLLSCAN ou IXSCAN) : COLLSCAN
db.transactions.find({
  Distance_From_Home: { $gt: 100 },
  Unusual_Time_Transaction: true,
  Fraud_Label: "Fraud"
}).explain("executionStats")
// executionTimeMillis : 79
// totalDocsExamined : 50000
// nReturned : 1231
// Le stage utilisé (COLLSCAN ou IXSCAN) : COLLSCAN

// Q4.2.1  Créez un index sur le champ Fraud_Label. Ré-exécutez la requête de la question 4.1.1 et
// comparez les performances. 
db.transactions.createIndex({ Fraud_Label: 1 })
db.transactions.find({
  'Transaction_Amount (in Million)': { $gt: 5 },
  Fraud_Label: "Fraud",
  Is_International_Transaction: true
}).explain("executionStats")
// executionTimeMillis : 9
// totalDocsExamined : 50000
// nReturned : 679
// Le stage utilisé (COLLSCAN ou IXSCAN) : IXSCAN
//  on observe que le stage utiliser a changer 

// Q4.2.2 en se basant sur la regle ESR (Equality, Sort, Range), créez des index composés pour optimiser cette requete.
// db.transactions.find({
//  Customer_ID: "CUST0012345",
//  Transaction_Amount: { $gte: 1, $lte: 10 }
// }).sort({ Transaction_Date: -1 })
db.transactions.createIndex({ Customer_ID: 1, Transaction_Date: -1, 'Transaction_Amount (in Million)': 1 })
db.transactions.find({
  Customer_ID: "24239",
  'Transaction_Amount (in Million)': { $gte: 1, $lte: 10 }
}).sort({ Transaction_Date: -1 }).explain("executionStats")

// on commence par E donc ID du client, ensuite S pour la date de transaction et enfin R pour le montant de la transaction

// Q4.2.3 creer des index qui optimise les recherche par localisation et categorie de marchand
db.transactions.createIndex({ Transaction_Location: 1, Merchant_Category: 1 })

db.transactions.find({
  Transaction_Location: "Singapore",
  Merchant_Category: "Electronics"
}).explain("executionStats")
// tres efficace 

// Q4.2.4 Le champ IP_Address doit être unique pour des raisons de sécurité. Créez l'index
// approprié. Que se passe-t-il s'il existe des doublons ?
//  Comment gérer cette situation ?
// il se passe que des doulons existe deja a cause des ID null 
//  pour regler ça on va concatener la valeur null avec L'ID de la transaction qui est unique normaleù,t
db.transactions.updateMany({
  IP_Address: null
}, [{
  $set: {
    IP_Address: { $concat: ["null", { $toString: "$Transaction_ID" }] }
  }
}]
)

// on peut maintenant creer l'index unique
db.transactions.createIndex({ IP_Address: 1 }, { unique: true })

// Q4.3.1 Creer un index partiel qui indexe unqiuement les transactions frauduleuses avec un montant superier a 1millions 
db.transactions.createIndex({ Fraud_Label: 1, 'Transaction_Amount (in Million)': 1 },
  {
    partialFilterExpression: { Fraud_Label: "Fraud", 'Transaction_Amount (in Million)': { $gt: 1 } },
    name: "Transaction_fraud"
  })
// ce type d'index est utile car il permet d'optimiser les requetes specifique 

// Q4.3.2 Certains clients n'ont pas de Previous_Fraud_Count (champ manquant). 
// Créez un index sparse approprié pour ce champ.
db.transactions.createIndex({ Previous_Fraud_Count: 1 }, { sparse: true })
// la difference avec un index normal est que l'index parse ignore les docs qui n'ont pas ce champs donc on gange du temps 


// Q4.3.3 listez tout les index de la collection avec leur taille
// identifiz s'il existe des index inutilisés ou redondants
db.transactions.aggregate([{ $indexStats: {} }])
// l'index Transaction_fraud est redondant pour y remedier on pourriat le suprimer 
db.transactions.dropIndex("Transaction_fraud")

// Q4.1.1 Créez un index qui permet d'exécuter cette requête en tant que "covered query" (requête couverte) 
// db.transactions.find(
//  { Customer_ID: "CUST0012345" },
//  { Customer_ID: 1, Transaction_Amount: 1, Transaction_Date: 1, _id: 0 }
// )
db.transactions.createIndex({ Customer_ID: 1, 'Transaction_Amount (in Million)': 1, Transaction_Date: 1 })
// Vérifiez avec .explain() que totalDocsExamined est à 0.
db.transactions.find(
  { Customer_ID: "24239" },
  { Customer_ID: 1, 'Transaction_Amount (in Million)': 1, Transaction_Date: 1, _id: 0 }
).explain("executionStats")
// totalDocsExamined est à 0 voir capture d'ecran 4.4.1.png

// Q5.1.1 Créez un pipeline d'agrégation qui calcule, pour chaque type de carte (Card_Type), le montant total des transactions, 
// le montant moyen, et le nombre de transactions. Triez par montant total décroissant.
db.transactions.aggregate([{
  $group: {
    _id: "$Card_Type",
    montant_Total: { $sum: '$Transaction_Amount (in Million)' },
    nombre_transaction: { $sum: 1 }
  }
},
{
  $project: {
    _id: 1,
    montant_Total: 1,
    nombre_transaction: 1,
    montant_moyen: { $divide: ["$montant_Total", "$nombre_transaction"] }
  }
},
{ $sort: { montant_Total: -1 } }
])

// Q5.1.2  Calculez pour chaque catégorie de marchand :
// Le nombre total de transactions
// Le nombre de fraudes
// Le taux de fraude (en %)
// Le montant moyen des fraudes
// Affichez uniquement les catégories avec un taux de fraude supérieur à 10%.

db.transactions.aggregate([{
  $group: {
    _id: "$Merchant_Category",
    nombre_transaction: { $sum: 1 },
    nombre_fraud: { $sum: { $cond: { if: { $eq: ['$Fraud_Label', 'Fraud'] }, then: 1, else: 0 } } },
    montant_fraud_total: { $sum: { $cond: { if: { $eq: ['$Fraud_Label', 'Fraud'] }, then: '$Transaction_Amount (in Million)', else: 0 } } }

  }
},
{
  $project: {
    _id: 1,
    nombre_transaction: 1,
    nombre_fraud: 1,
    taux_fraud: { $multiply: [{ $divide: ["$nombre_fraud", "$nombre_transaction"] }, 100] },
    montant_moyen_fraude: { $divide: ["$montant_fraud_total", "$nombre_fraud"] }
  }
},
{
  $match: {
    taux_fraud: { $gt: 10 }
  }
}])

// Q5.1.3 Identifiez les 20 clients ayant le solde de compte le plus élevé 
// (Account_Balance). Pour chacun, affichez leur Customer_ID, leur solde, 
// et le nombre total de leurs transactions.

db.transactions.aggregate([{
  $group: {
    _id: "$Customer_ID",
    solde: { $max: '$Account_Balance (in Million)' },
    nombre_transaction: { $sum: 1 }
  }
},
{
  $project: {
    _id: 1,
    solde: 1,
    nombre_transaction: 1
  }
},
{
  $sort: { solde: -1 }
},
{
  $limit: 20

}])

//  Q5.2.1 Créez une analyse hebdomadaire des fraudes : pour chaque semaine, calculez :
// Le nombre total de transactions
// Le nombre de fraudes
// Le montant total des fraudes
// Le montant moyen par transaction frauduleuse