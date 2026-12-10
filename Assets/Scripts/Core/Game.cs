using System;
using System.Collections.Generic;
using System.Globalization;

namespace AbejaGuerrera.Core
{
    /// <summary>
    /// El core loop completo, sin nada de Unity adentro (así se puede probar fácil):
    /// 1. La abeja pelea sola contra la oleada.
    /// 2. Al vencerla gana oro y taps de colmena, y pasa a la etapa siguiente.
    /// 3. Cada tap en la colmena da 1 ítem (rareza según el nivel de colmena).
    /// 4. El ítem se equipa (el viejo se vende) o se descarta por oro.
    /// 5. El oro mejora la colmena (niveles 1 a 30).
    /// 6. Al vencer la etapa de Parametros se elige clase.
    /// </summary>
    public class Game
    {
        public const double PauseBetweenWaves = 0.6;   // segundos de "caminar" entre oleadas
        public const double MonsterAttacksPerSecond = 1.0;
        public const double DefenseConstant = 100.0;   // daño recibido = ATK × 100 / (100 + DEF)
        public const int MaxLogLines = 6;

        public readonly BalanceData Data;
        public readonly SaveData Save;
        private readonly Random rng;

        // Estado de la pelea actual (no se guarda: al volver a abrir el juego la oleada arranca de nuevo).
        public WaveData CurrentWave { get; private set; }
        public int MonstersLeft { get; private set; }
        public double MonsterHp { get; private set; }
        public double BeeHp { get; private set; }
        public Stats BeeStats { get; private set; }
        public bool IsResting => restTimer > 0;
        public bool NeedsClassChoice => Save.classId == 0 && Save.highestStage >= Data.parameters.classChoiceStage;

        public readonly List<string> Log = new List<string>();

        private double beeAttackTimer;
        private double monsterAttackTimer;
        private double restTimer;

        public Game(BalanceData data, SaveData save = null, int? seed = null)
        {
            Data = data;
            Save = save ?? new SaveData();
            rng = seed.HasValue ? new Random(seed.Value) : new Random();

            if (Save.equipped == null || Save.equipped.Length != data.slots.Length)
            {
                var old = Save.equipped;
                Save.equipped = new Item[data.slots.Length];
                for (int i = 0; i < Save.equipped.Length; i++)
                    Save.equipped[i] = old != null && i < old.Length && old[i] != null ? old[i] : new Item { slot = i };
            }
            if (Save.pendingItem == null) Save.pendingItem = new Item();

            RecalculateStats();
            StartWave();
        }

        // ---------------------------------------------------------------- Pelea

        /// <summary>Avanza la simulación "dt" segundos. Llamalo una vez por frame.</summary>
        public void Tick(double dt)
        {
            if (NeedsClassChoice) return;   // pausa hasta que se elija clase

            if (restTimer > 0)
            {
                restTimer -= dt;
                return;
            }

            // La abeja ataca al monstruo de adelante.
            beeAttackTimer += dt;
            double beeInterval = 1.0 / Math.Max(0.01, BeeStats.attackSpeed);
            while (beeAttackTimer >= beeInterval && MonstersLeft > 0)
            {
                beeAttackTimer -= beeInterval;
                bool crit = rng.NextDouble() < BeeStats.critChance;
                MonsterHp -= BeeStats.atk * (crit ? BeeStats.critDamage : 1.0);
                if (MonsterHp <= 0)
                {
                    MonstersLeft--;
                    MonsterHp = CurrentWave.monsterHp;
                    monsterAttackTimer = 0;
                }
            }
            if (MonstersLeft <= 0)
            {
                WinWave();
                return;
            }

            // Solo el monstruo de adelante pelea con la abeja.
            monsterAttackTimer += dt;
            double monsterInterval = 1.0 / MonsterAttacksPerSecond;
            while (monsterAttackTimer >= monsterInterval)
            {
                monsterAttackTimer -= monsterInterval;
                BeeHp -= DamageTaken(CurrentWave.monsterAtk);
                if (BeeHp <= 0)
                {
                    LoseWave();
                    return;
                }
            }
        }

        public double DamageTaken(double monsterAtk) => monsterAtk * DefenseConstant / (DefenseConstant + BeeStats.def);

        private void StartWave()
        {
            CurrentWave = Data.GetWave(Save.stage);
            MonstersLeft = CurrentWave.monsters;
            MonsterHp = CurrentWave.monsterHp;
            BeeHp = BeeStats.hp;
            beeAttackTimer = 0;
            monsterAttackTimer = 0;
        }

        private void WinWave()
        {
            Save.gold += CurrentWave.gold;
            Save.hiveTaps += CurrentWave.taps;
            if (Save.stage > Save.highestStage) Save.highestStage = Save.stage;
            AddLog($"¡Etapa {Save.stage} vencida! +{Format(CurrentWave.gold)} oro, +{CurrentWave.taps} taps");
            Save.stage++;
            restTimer = PauseBetweenWaves;
            StartWave();
        }

        private void LoseWave()
        {
            AddLog($"La abeja cayó en la etapa {Save.stage}. Volvé a la colmena a buscar mejor equipo.");
            // Si perdés, volvés una etapa para seguir juntando oro y taps (como en los idle RPG del género).
            if (Save.stage > 1) Save.stage--;
            restTimer = PauseBetweenWaves;
            StartWave();
        }

        // ---------------------------------------------------------------- Colmena

        public HiveLevelData CurrentHive => Data.GetHiveLevel(Save.hiveLevel);
        public bool HiveIsMax => Save.hiveLevel >= Data.MaxHiveLevel;
        public double HiveUpgradeCost => HiveIsMax ? 0 : CurrentHive.upgradeCost;
        public bool CanTapHive => Save.hiveTaps > 0 && !Save.hasPendingItem;
        public bool CanUpgradeHive => !HiveIsMax && Save.gold >= HiveUpgradeCost;

        /// <summary>Gasta 1 tap y saca 1 ítem de la colmena. Devuelve null si no se puede.</summary>
        public Item TapHive()
        {
            if (!CanTapHive) return null;
            Save.hiveTaps--;

            HiveLevelData hive = CurrentHive;
            int rarity = RollRarity(hive.rarityChances);
            int slot = rng.Next(Data.slots.Length);
            var item = new Item
            {
                slot = slot,
                rarity = rarity,
                level = hive.itemLevel,
                value = Item.ComputeValue(Data, slot, rarity, hive.itemLevel),
            };
            Save.pendingItem = item;
            Save.hasPendingItem = true;
            return item;
        }

        private int RollRarity(double[] chances)
        {
            double roll = rng.NextDouble();
            double acc = 0;
            int lastPossible = 0;
            for (int i = 0; i < chances.Length; i++)
            {
                if (chances[i] <= 0) continue;
                lastPossible = i;
                acc += chances[i];
                if (roll < acc) return i;
            }
            return lastPossible; // por si la suma da 0,9999 por redondeo
        }

        public Item PendingItem => Save.hasPendingItem ? Save.pendingItem : null;
        public Item EquippedIn(int slot) => IsEmpty(Save.equipped[slot]) ? null : Save.equipped[slot];
        public static bool IsEmpty(Item item) => item == null || item.value <= 0;

        /// <summary>True si el ítem pendiente es mejor que el que ya tenés en ese espacio.</summary>
        public bool PendingIsUpgrade
        {
            get
            {
                Item p = PendingItem;
                if (p == null) return false;
                Item current = EquippedIn(p.slot);
                return current == null || p.value > current.value;
            }
        }

        public double DiscardGold(Item item) => IsEmpty(item) ? 0 : Data.rarities[item.rarity].discardGold;

        /// <summary>Equipa el ítem pendiente. El que tenías en ese espacio se vende por oro.</summary>
        public void EquipPending()
        {
            Item p = PendingItem;
            if (p == null) return;
            Item old = EquippedIn(p.slot);
            if (old != null) Save.gold += DiscardGold(old);
            Save.equipped[p.slot] = p;
            ClearPending();
            double oldHp = BeeStats.hp;
            RecalculateStats();
            BeeHp += BeeStats.hp - oldHp; // si subió la vida máxima, se nota enseguida
            if (BeeHp > BeeStats.hp) BeeHp = BeeStats.hp;
        }

        /// <summary>Descarta el ítem pendiente y da oro según su rareza.</summary>
        public void DiscardPending()
        {
            Item p = PendingItem;
            if (p == null) return;
            Save.gold += DiscardGold(p);
            ClearPending();
        }

        private void ClearPending()
        {
            Save.hasPendingItem = false;
            Save.pendingItem = new Item();
        }

        public bool UpgradeHive()
        {
            if (!CanUpgradeHive) return false;
            Save.gold -= HiveUpgradeCost;
            Save.hiveLevel++;
            AddLog($"¡Colmena mejorada a nivel {Save.hiveLevel}!");
            return true;
        }

        // ---------------------------------------------------------------- Clase y stats

        public ClassData CurrentClass => Data.classes[Math.Min(Save.classId, Data.classes.Length - 1)];

        /// <summary>Elige clase (1 = Mago, 2 = Arquero, 3 = Espadachín). Solo se puede una vez.</summary>
        public bool ChooseClass(int classId)
        {
            if (!NeedsClassChoice || classId <= 0 || classId >= Data.classes.Length) return false;
            Save.classId = classId;
            RecalculateStats();
            BeeHp = BeeStats.hp;
            AddLog($"¡Ahora sos {Data.classes[classId].name}!");
            return true;
        }

        public void RecalculateStats()
        {
            BalanceParameters p = Data.parameters;
            double hp = p.baseHp, atk = p.baseAtk, def = p.baseDef;
            for (int i = 0; i < Save.equipped.Length; i++)
            {
                Item item = EquippedIn(i);
                if (item == null) continue;
                switch (Item.ParseStat(Data.slots[i].stat))
                {
                    case StatType.Atk: atk += item.value; break;
                    case StatType.Hp: hp += item.value; break;
                    case StatType.Def: def += item.value; break;
                }
            }

            // Supuesto: la clase multiplica el total (base + equipo), así la elección pesa todo el juego.
            ClassData c = CurrentClass;
            BeeStats = new Stats
            {
                hp = hp * c.hpMult,
                atk = atk * c.atkMult,
                def = def * c.defMult,
                attackSpeed = p.baseAttackSpeed * c.attackSpeedMult,
                critChance = p.baseCritChance + c.critChanceBonus,
                critDamage = p.baseCritDamage + c.critDamageBonus,
            };
        }

        // ---------------------------------------------------------------- Utilidades

        private void AddLog(string line)
        {
            Log.Add(line);
            if (Log.Count > MaxLogLines) Log.RemoveAt(0);
        }

        /// <summary>Números cortos: 1.234 → "1,2K", 5.600.000 → "5,6M".</summary>
        public static string Format(double n)
        {
            string[] suffix = { "", "K", "M", "B", "T", "aa", "ab", "ac", "ad" };
            int i = 0;
            while (Math.Abs(n) >= 1000 && i < suffix.Length - 1) { n /= 1000; i++; }
            string s = i == 0 ? Math.Floor(n).ToString("0", CultureInfo.InvariantCulture)
                             : n.ToString(n < 10 ? "0.0" : "0", CultureInfo.InvariantCulture);
            return s.Replace('.', ',') + suffix[i];
        }
    }
}
