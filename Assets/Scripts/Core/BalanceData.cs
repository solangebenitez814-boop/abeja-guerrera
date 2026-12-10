using System;
using System.Collections.Generic;

namespace AbejaGuerrera.Core
{
    // Estas clases reflejan EXACTAMENTE el archivo Assets/Resources/Balance/balance.json,
    // que se genera desde la planilla con tools/export_balance.py.
    // Si cambiás un nombre acá, también hay que cambiarlo en el exportador.

    [Serializable]
    public class BalanceData
    {
        public int version;
        public BalanceParameters parameters;
        public RarityData[] rarities;
        public HiveLevelData[] hiveLevels;
        public ClassData[] classes;
        public SlotData[] slots;
        public MapData[] maps;
        public WaveData[] waves;

        public int MaxHiveLevel => hiveLevels.Length;

        public HiveLevelData GetHiveLevel(int level)
        {
            if (level < 1) level = 1;
            if (level > hiveLevels.Length) level = hiveLevels.Length;
            return hiveLevels[level - 1];
        }

        /// <summary>
        /// Devuelve la oleada de una etapa global (1, 2, 3...).
        /// La planilla trae las primeras 1000 etapas. Después de eso seguimos en "Infinito":
        /// cada 100 niveles se vuelve a aplicar el salto del último mapa (HP, ATK y oro).
        /// </summary>
        public WaveData GetWave(int stage)
        {
            if (stage < 1) stage = 1;
            if (stage <= waves.Length) return waves[stage - 1];

            MapData last = maps[maps.Length - 1];
            int levels = Math.Max(1, last.levels);
            int extra = stage - waves.Length;                  // cuántas etapas pasamos el final de la tabla
            int cycles = (extra + levels - 1) / levels;         // cuántas veces hay que aplicar el salto
            WaveData template = waves[waves.Length - levels + ((extra - 1) % levels)];

            return new WaveData
            {
                stage = stage,
                mapName = last.name,
                levelInMap = template.levelInMap,
                isBoss = template.isBoss,
                monsters = template.monsters,
                monsterHp = template.monsterHp * Math.Pow(last.hpJump, cycles),
                monsterAtk = template.monsterAtk * Math.Pow(last.atkJump, cycles),
                gold = template.gold * Math.Pow(last.goldJump, cycles),
                taps = template.taps,
            };
        }
    }

    [Serializable]
    public class BalanceParameters
    {
        public double baseHp;
        public double baseAtk;
        public double baseDef;
        public double baseAttackSpeed;
        public double baseCritChance;
        public double baseCritDamage;
        public int classChoiceStage;
        public int bossEvery;
        public int bossExtraTaps;
        public double itemLevelsPerHiveLevel;
        public double itemStatGrowth;
    }

    [Serializable]
    public class RarityData
    {
        public int id;
        public string name;
        public double statMultiplier;
        public double discardGold;
    }

    [Serializable]
    public class HiveLevelData
    {
        public int level;
        public double upgradeCost;      // 0 = nivel máximo
        public int itemLevel;
        public double[] rarityChances;  // una probabilidad por rareza, en el mismo orden que "rarities"
    }

    [Serializable]
    public class ClassData
    {
        public int id;
        public string name;
        public double hpMult;
        public double atkMult;
        public double defMult;
        public double attackSpeedMult;
        public double critChanceBonus;
        public double critDamageBonus;
        public string role;
    }

    [Serializable]
    public class SlotData
    {
        public int id;
        public string name;
        public string stat;   // "ATK", "HP" o "DEF"
        public double baseValue;
    }

    [Serializable]
    public class MapData
    {
        public int id;
        public string name;
        public int levels;
        public int firstStage;
        public double hpJump;
        public double atkJump;
        public double goldJump;
    }

    [Serializable]
    public class WaveData
    {
        public int stage;
        public string mapName;
        public int levelInMap;
        public bool isBoss;
        public int monsters;
        public double monsterHp;
        public double monsterAtk;
        public double gold;
        public int taps;
    }
}
