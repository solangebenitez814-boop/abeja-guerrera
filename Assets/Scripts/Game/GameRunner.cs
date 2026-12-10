using AbejaGuerrera.Core;
using UnityEngine;

namespace AbejaGuerrera.UnityView
{
    /// <summary>
    /// Conecta el core loop (carpeta Core) con Unity: carga el balance, guarda la partida
    /// y dibuja una interfaz provisoria con IMGUI (botones simples hechos por código).
    ///
    /// No hace falta armar ninguna escena: al apretar Play, este script se crea solo.
    /// Más adelante la interfaz provisoria se reemplaza por arte y UI de verdad.
    /// </summary>
    public class GameRunner : MonoBehaviour
    {
        private const string SaveKey = "abeja_guerrera_save";
        private const float AutoSaveSeconds = 5f;

        // Resolución de referencia vertical (celular). Todo se escala a la pantalla real.
        private const float RefWidth = 720f;
        private const float RefHeight = 1280f;

        private Core.Game game;
        private float saveTimer;
        private int speedIndex;
        private static readonly int[] Speeds = { 1, 2, 5 };

        private GUIStyle label, labelCenter, title, button, bigButton, box;

        private static readonly Color[] RarityColors =
        {
            new Color(0.75f, 0.75f, 0.75f), // Normal
            new Color(0.55f, 0.85f, 0.55f), // Útil
            new Color(0.30f, 0.80f, 0.30f), // Calidad superior
            new Color(0.35f, 0.65f, 1.00f), // Bien
            new Color(0.20f, 0.45f, 1.00f), // Muy bien
            new Color(0.65f, 0.40f, 1.00f), // Excelente
            new Color(0.85f, 0.30f, 0.95f), // Épico
            new Color(1.00f, 0.60f, 0.15f), // Mítico
            new Color(1.00f, 0.35f, 0.35f), // Misterioso
            new Color(0.85f, 0.15f, 0.15f), // Ancestral
            new Color(1.00f, 0.85f, 0.10f), // Legendario
            new Color(0.20f, 1.00f, 0.95f), // Exótico
        };

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        private static void CreateIfMissing()
        {
            if (FindAnyObjectByType<GameRunner>() != null) return;
            var go = new GameObject("GameRunner");
            go.AddComponent<GameRunner>();
            DontDestroyOnLoad(go);
        }

        private void Awake()
        {
            Application.targetFrameRate = 60;
            Screen.orientation = ScreenOrientation.Portrait;

            var json = Resources.Load<TextAsset>("Balance/balance");
            if (json == null)
            {
                Debug.LogError("No encuentro Assets/Resources/Balance/balance.json");
                enabled = false;
                return;
            }
            BalanceData data = JsonUtility.FromJson<BalanceData>(json.text);
            game = new Core.Game(data, LoadSave());
        }

        private void Update()
        {
            if (game == null) return;
            game.Tick(Time.deltaTime * Speeds[speedIndex]);

            saveTimer += Time.deltaTime;
            if (saveTimer >= AutoSaveSeconds) { saveTimer = 0; WriteSave(); }
        }

        private void OnApplicationPause(bool paused) { if (paused) WriteSave(); }
        private void OnApplicationQuit() { WriteSave(); }

        // ---------------------------------------------------------------- Guardado

        private static SaveData LoadSave()
        {
            string raw = PlayerPrefs.GetString(SaveKey, "");
            if (string.IsNullOrEmpty(raw)) return null;
            try { return JsonUtility.FromJson<SaveData>(raw); }
            catch { return null; }
        }

        private void WriteSave()
        {
            if (game == null) return;
            PlayerPrefs.SetString(SaveKey, JsonUtility.ToJson(game.Save));
            PlayerPrefs.Save();
        }

        private void ResetSave()
        {
            PlayerPrefs.DeleteKey(SaveKey);
            game = new Core.Game(game.Data);
        }

        // ---------------------------------------------------------------- Interfaz provisoria

        private void SetupStyles()
        {
            if (label != null) return;
            label = new GUIStyle(GUI.skin.label) { fontSize = 24, wordWrap = true };
            labelCenter = new GUIStyle(label) { alignment = TextAnchor.MiddleCenter };
            title = new GUIStyle(label) { fontSize = 30, fontStyle = FontStyle.Bold };
            button = new GUIStyle(GUI.skin.button) { fontSize = 24 };
            bigButton = new GUIStyle(GUI.skin.button) { fontSize = 34, fontStyle = FontStyle.Bold };
            box = new GUIStyle(GUI.skin.box);
        }

        private void OnGUI()
        {
            if (game == null) return;
            SetupStyles();

            float scale = Mathf.Min(Screen.width / RefWidth, Screen.height / RefHeight);
            float offsetX = (Screen.width - RefWidth * scale) / 2f;
            GUI.matrix = Matrix4x4.TRS(new Vector3(offsetX, 0, 0), Quaternion.identity, new Vector3(scale, scale, 1));

            Fill(new Rect(0, 0, RefWidth, RefHeight), new Color(0.12f, 0.10f, 0.06f));

            DrawTopBar(new Rect(20, 15, 680, 110));
            DrawBattle(new Rect(20, 130, 680, 260));
            DrawHive(new Rect(20, 400, 680, 330));
            DrawEquipment(new Rect(20, 740, 680, 330));
            DrawLog(new Rect(20, 1080, 680, 185));

            if (game.NeedsClassChoice) DrawClassChoice();
        }

        private void DrawTopBar(Rect r)
        {
            WaveData w = game.CurrentWave;
            GUI.Label(new Rect(r.x, r.y, 460, 40), $"Etapa {w.stage} · {w.mapName} {w.levelInMap}" + (w.isBoss ? "  ¡JEFE!" : ""), title);
            GUI.Label(new Rect(r.x, r.y + 42, 680, 32),
                $"Oro: {Core.Game.Format(game.Save.gold)}    Taps: {game.Save.hiveTaps}    Clase: {game.CurrentClass.name}", label);
            Stats s = game.BeeStats;
            GUI.Label(new Rect(r.x, r.y + 74, 680, 32),
                $"ATK {Core.Game.Format(s.atk)}  HP {Core.Game.Format(s.hp)}  DEF {Core.Game.Format(s.def)}  DPS {Core.Game.Format(s.Dps)}", label);

            if (GUI.Button(new Rect(r.xMax - 200, r.y, 95, 40), $"x{Speeds[speedIndex]}", button))
                speedIndex = (speedIndex + 1) % Speeds.Length;
            if (GUI.Button(new Rect(r.xMax - 95, r.y, 95, 40), "Reset", button))
                ResetSave();
        }

        private void DrawBattle(Rect r)
        {
            GUI.Box(r, "", box);
            Fill(new Rect(r.x, r.y, r.width, r.height), new Color(0.35f, 0.55f, 0.30f));

            // Abeja (provisoria: un cuadrado amarillo con rayas)
            var bee = new Rect(r.x + 60, r.y + 70, 110, 110);
            Fill(bee, new Color(1f, 0.82f, 0.1f));
            Fill(new Rect(bee.x + 30, bee.y, 18, bee.height), Color.black);
            Fill(new Rect(bee.x + 70, bee.y, 18, bee.height), Color.black);
            GUI.Label(new Rect(bee.x - 20, bee.yMax + 5, 150, 30), "Abeja", labelCenter);
            Bar(new Rect(r.x + 30, r.y + 25, 260, 26), game.BeeHp / game.BeeStats.hp, new Color(0.2f, 0.85f, 0.2f),
                $"{Core.Game.Format(game.BeeHp)} / {Core.Game.Format(game.BeeStats.hp)}");

            if (game.IsResting)
            {
                GUI.Label(new Rect(r.x + 350, r.y + 110, 300, 40), "Avanzando...", labelCenter);
                return;
            }

            // Monstruo de adelante
            WaveData w = game.CurrentWave;
            float size = w.isBoss ? 150 : 100;
            var mon = new Rect(r.x + 480 - size / 2 + 50, r.y + 180 - size, size, size);
            Fill(mon, w.isBoss ? new Color(0.55f, 0.05f, 0.1f) : new Color(0.5f, 0.2f, 0.6f));
            GUI.Label(new Rect(r.x + 400, r.y + 190, 260, 30), w.isBoss ? "JEFE" : $"Monstruos: {game.MonstersLeft}", labelCenter);
            Bar(new Rect(r.x + 390, r.y + 25, 260, 26), game.MonsterHp / w.monsterHp, new Color(0.9f, 0.2f, 0.2f),
                $"{Core.Game.Format(game.MonsterHp)} / {Core.Game.Format(w.monsterHp)}");
        }

        private void DrawHive(Rect r)
        {
            GUI.Box(r, "", box);
            HiveLevelData hive = game.CurrentHive;
            GUI.Label(new Rect(r.x + 15, r.y + 10, 400, 36), $"Colmena nivel {game.Save.hiveLevel}", title);

            string upText = game.HiveIsMax ? "Colmena al máximo" : $"Mejorar ({Core.Game.Format(game.HiveUpgradeCost)} oro)";
            GUI.enabled = game.CanUpgradeHive;
            if (GUI.Button(new Rect(r.xMax - 300, r.y + 10, 285, 44), upText, button)) game.UpgradeHive();
            GUI.enabled = true;

            Item pending = game.PendingItem;
            if (pending == null)
            {
                GUI.enabled = game.CanTapHive;
                if (GUI.Button(new Rect(r.x + 140, r.y + 80, 400, 200), $"TOCAR COLMENA\n({game.Save.hiveTaps} taps)", bigButton))
                    game.TapHive();
                GUI.enabled = true;
                GUI.Label(new Rect(r.x + 15, r.y + 285, 650, 36), $"Nivel de los ítems: {hive.itemLevel}", labelCenter);
                return;
            }

            // Salió un ítem: equipar o descartar
            Item current = game.EquippedIn(pending.slot);
            GUI.Label(new Rect(r.x + 15, r.y + 65, 650, 34), "¡Salió un ítem!", labelCenter);
            ItemCard(new Rect(r.x + 15, r.y + 105, 320, 130), "Nuevo", pending);
            ItemCard(new Rect(r.x + 345, r.y + 105, 320, 130), "Equipado", current);

            string equipText = game.PendingIsUpgrade ? "Equipar (¡mejor!)" : "Equipar";
            if (GUI.Button(new Rect(r.x + 15, r.y + 250, 320, 66), equipText, bigButton)) game.EquipPending();
            if (GUI.Button(new Rect(r.x + 345, r.y + 250, 320, 66), $"Descartar (+{Core.Game.Format(game.DiscardGold(pending))} oro)", button))
                game.DiscardPending();
        }

        private void ItemCard(Rect r, string header, Item item)
        {
            GUI.Box(r, "", box);
            GUI.Label(new Rect(r.x + 10, r.y + 5, r.width - 20, 30), header, label);
            if (item == null)
            {
                GUI.Label(new Rect(r.x + 10, r.y + 45, r.width - 20, 30), "(vacío)", label);
                return;
            }
            SlotData slot = game.Data.slots[item.slot];
            Color old = GUI.color;
            GUI.color = RarityColors[item.rarity % RarityColors.Length];
            GUI.Label(new Rect(r.x + 10, r.y + 40, r.width - 20, 30), $"{slot.name} · {game.Data.rarities[item.rarity].name}", label);
            GUI.color = old;
            GUI.Label(new Rect(r.x + 10, r.y + 75, r.width - 20, 30), $"Nv {item.level}   {slot.stat} +{Core.Game.Format(item.value)}", label);
        }

        private void DrawEquipment(Rect r)
        {
            GUI.Box(r, "", box);
            GUI.Label(new Rect(r.x + 15, r.y + 8, 400, 36), "Equipo", title);
            for (int i = 0; i < game.Data.slots.Length; i++)
            {
                int col = i % 2, row = i / 2;
                var cell = new Rect(r.x + 15 + col * 330, r.y + 55 + row * 54, 320, 48);
                Item item = game.EquippedIn(i);
                SlotData slot = game.Data.slots[i];
                Fill(cell, item == null ? new Color(0.2f, 0.2f, 0.2f) : Darken(RarityColors[item.rarity % RarityColors.Length]));
                string text = item == null ? $"{slot.name}: —" : $"{slot.name}: {slot.stat} +{Core.Game.Format(item.value)}";
                GUI.Label(new Rect(cell.x + 8, cell.y + 8, cell.width - 16, 34), text, label);
            }
        }

        private void DrawLog(Rect r)
        {
            GUI.Box(r, "", box);
            float y = r.y + 5;
            foreach (string line in game.Log)
            {
                GUI.Label(new Rect(r.x + 10, y, r.width - 20, 30), line, label);
                y += 29;
            }
        }

        private void DrawClassChoice()
        {
            Fill(new Rect(0, 0, RefWidth, RefHeight), new Color(0, 0, 0, 0.8f));
            GUI.Label(new Rect(40, 200, 640, 60), "¡Elegí tu clase!", new GUIStyle(title) { alignment = TextAnchor.MiddleCenter, fontSize = 44 });
            for (int i = 1; i < game.Data.classes.Length; i++)
            {
                ClassData c = game.Data.classes[i];
                var r = new Rect(60, 300 + (i - 1) * 230, 600, 210);
                if (GUI.Button(r, "", bigButton)) game.ChooseClass(i);
                GUI.Label(new Rect(r.x + 20, r.y + 15, r.width - 40, 50), c.name, title);
                GUI.Label(new Rect(r.x + 20, r.y + 65, r.width - 40, 40), c.role, label);
                GUI.Label(new Rect(r.x + 20, r.y + 110, r.width - 40, 80),
                    $"HP ×{c.hpMult}  ATK ×{c.atkMult}  DEF ×{c.defMult}\nVel. ×{c.attackSpeedMult}  Crít. +{c.critChanceBonus * 100:0}%", label);
            }
        }

        // ---------------------------------------------------------------- Ayudas de dibujo

        private static Color Darken(Color c) => new Color(c.r * 0.55f, c.g * 0.55f, c.b * 0.55f, 1f);

        private static void Fill(Rect r, Color c)
        {
            Color old = GUI.color;
            GUI.color = c;
            GUI.DrawTexture(r, Texture2D.whiteTexture);
            GUI.color = old;
        }

        private void Bar(Rect r, double fraction, Color c, string text)
        {
            Fill(r, new Color(0, 0, 0, 0.6f));
            Fill(new Rect(r.x, r.y, r.width * Mathf.Clamp01((float)fraction), r.height), c);
            GUI.Label(r, text, new GUIStyle(labelCenter) { fontSize = 20 });
        }
    }
}
