using System;

namespace AbejaGuerrera.Core
{
    public enum StatType { Atk, Hp, Def }

    /// <summary>Un ítem de equipamiento que salió de la colmena.</summary>
    [Serializable]
    public class Item
    {
        public int slot;      // índice en BalanceData.slots (0 = Arma, 1 = Antifaz, ...)
        public int rarity;    // índice en BalanceData.rarities (0 = Normal ... 11 = Exótico)
        public int level;     // nivel del ítem (nivel de colmena × factor)
        public double value;  // valor del stat principal

        public static StatType ParseStat(string stat)
        {
            switch (stat)
            {
                case "ATK": return StatType.Atk;
                case "HP": return StatType.Hp;
                case "DEF": return StatType.Def;
                default: throw new ArgumentException("Stat desconocido: " + stat);
            }
        }

        /// <summary>Stat = base × multiplicador de rareza × (1 + crecimiento)^(nivel − 1). Igual que la hoja Equipamiento.</summary>
        public static double ComputeValue(BalanceData data, int slot, int rarity, int level)
        {
            return data.slots[slot].baseValue
                 * data.rarities[rarity].statMultiplier
                 * Math.Pow(1 + data.parameters.itemStatGrowth, level - 1);
        }
    }
}
