// ====================================================================
// --- 核心配置 ---
// ====================================================================

const CONFIG = {
    EQUIPMENT_SLOTS: {
        "Head": { type: "防具", limit: 1 }, "Body": { type: "防具", limit: 1 },
        "Feet": { type: "防具", limit: 1 }, "MainHand": { type: "武器", limit: 1 },
        "OffHand": { type: "武器/盾牌", limit: 1 }
    },
    WEAPON_CATEGORIES: { "SingleHand": "單手武器", "TwoHand": "雙手武器", "Shield": "盾牌" },
    GUILD_RANKS: { "F": 0, "E": 5, "D": 15, "C": 30, "B": 50, "A": 80, "S": 120, "SS": 200 },
    BASE_PRICE: 50,
    RARITY_MULTIPLIERS: { "Common": 1.0, "Uncommon": 1.5, "Rare": 2.5, "Epic": 4.0, "Legendary": 7.0 }
};

const MASTERY_MAX_LEVEL = 80;
const MASTERY_REWARDS = {
    PASSIVE: { 5: "💥 暴擊率 +1%", 10: "💨 迴避率 +1%", 15: "🌟 基礎屬性加成提升 (5%)", 20: "🎯 命中率 +2%" },
    SKILL: { 10: "技能解鎖: 旋風斬", 20: "技能解鎖: 瞬步攻擊", 30: "技能解鎖: 終結技" }
};

const GUILD_MISSIONS = {
    "F": {
        "Main": [{ id: 1, name: "村長的要求：清除水井邊的異變史萊姆", reward: 300, lore: "去證明你的實力。", condition: "打敗史萊姆" }],
        "Side": [{ id: 101, name: "布告欄：尋找走失的小貓", reward: 50, specialReward: "貓薄荷 (稀有道具)", condition: "帶回小貓" }]
    }
};

const MONSTER_DATA = {
    "RottingZombie": { name: "腐爛殭屍", level: 5, baseStats: { HP: 150, ATK: 20, DEF: 10, SPD: 5 }, ability: "PoisonClaw", loot: [{ type: "money", amount: 100 }] },
    "SkeletonWarrior": { name: "骸骨戰士", level: 8, baseStats: { HP: 100, ATK: 35, DEF: 15, SPD: 15 }, ability: "BoneShield", loot: [{ type: "money", amount: 150 }] }
};

const CHEST_REWARD_TIERS = {
    1: { name: "普通寶箱 (顯眼)", moneyRange: [50, 100], itemRarity: "Common", weight: 60 },
    3: { name: "中級寶箱 (隱蔽)", moneyRange: [150, 300], itemRarity: "Rare", weight: 30 },
    5: { name: "稀有寶箱 (極隱蔽)", moneyRange: [500, 1000], itemRarity: "Epic", weight: 10 }
};

const MAP_DATA = {
    "ForestMap": {
        maxChests: 15,
        chests: [
            { id: 1, name: "路邊的木箱", obscurity: 1, opened: false }, 
            { id: 3, name: "瀑布後的寶箱", obscurity: 5, opened: false }
        ]
    }
};


// ====================================================================
// --- 輔助函數 ---
// ====================================================================

function getRandomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getLevelMultiplier(level) {
    if (level < 1) return 0;
    return Math.pow(level, 1.2);
}

function generateItemPrice(name, itemLevel, rarity, category = "N/A", slot = "N/A") {
    const rarityMult = CONFIG.RARITY_MULTIPLIERS[rarity] || 1.0;
    const levelMult = getLevelMultiplier(itemLevel);
    let calculatedPrice = CONFIG.BASE_PRICE * rarityMult * levelMult;
    const finalPrice = Math.floor(calculatedPrice);
    
    // 這裡只是簡化範例，實際屬性應根據等級和稀有度計算
    const attack = itemLevel * 5; 
    
    return {
        name, itemLevel, rarity, category, slot, price: finalPrice, attack,
        description: `Lv.${itemLevel} ${rarity} ${category}。`
    };
}

function generateChestReward(obscurityLevel) {
    const tier = CHEST_REWARD_TIERS[obscurityLevel];
    const money = getRandomInt(tier.moneyRange[0], tier.moneyRange[1]);
    const item = generateItemPrice(`${tier.itemRarity} 探索獎勵`, 1, tier.itemRarity, "道具");
    return { money, item, tierName: tier.name };
}

// ====================================================================
// --- 核心類別 ---
// ====================================================================

// --- 怪物類別 (Monster Class) ---
class Monster {
    constructor(monsterId) {
        const data = MONSTER_DATA[monsterId];
        this.id = monsterId;
        this.name = data.name;
        this.level = data.level;
        this.stats = { ...data.baseStats };
        this.currentHP = this.stats.HP;
        this.ability = data.ability;
        this.loot = data.loot;
    }
    isAlive() { return this.currentHP > 0; }
}


// --- 玩家類別 (Player Class) ---
class Player {
    constructor(name = "英雄") {
        this.name = name;
        this.stats = { STR: 10, DEX: 10, CON: 10, DEF: 5 }; // 增加 DEF 基礎屬性
        this.maxHP = 100;
        this.currentHP = 100;
        this.equipment = { Head: null, Body: null, Feet: null, MainHand: null, OffHand: null };
        this.weaponMastery = { SingleHand: 0, TwoHand: 0, Shield: 0 };
        this.masteryLevels = { SingleHand: 1, TwoHand: 1, Shield: 1 };
        this.masteryRewardsLearned = { SingleHand: [], TwoHand: [], Shield: [] };
        this.guildRank = "F";
        this.missionsCompleted = 0;
        this.money = 1000;
        this.openedChests = {}; 
        this.totalChestsFound = 0;
        this.statusEffects = { Poison: 0, Stun: 0 }; 
    }

    log(message, type = '') {
        const output = document.getElementById('game-output');
        const className = type ? `log-message-${type}` : '';
        if (output) {
            output.innerHTML += `<div class="${className}">${message}</div>`;
            output.scrollTop = output.scrollHeight;
        } else {
            console.log(message);
        }
    }

    displayStatus() {
        // 簡化顯示，實際應計算裝備和熟練度
        let status = `HP: ${this.currentHP}/${this.maxHP} | 金錢: ${this.money} | 等級: ${this.guildRank} | 任務數: ${this.missionsCompleted}`;
        if (this.statusEffects.Poison > 0) {
            status += ` 💀 [中毒: ${this.statusEffects.Poison} 回合]`;
        }
        document.getElementById('player-status').innerHTML = status;
    }

    // 簡化裝備邏輯
    equip(item) {
        this.equipment.MainHand = item;
        this.log(`✅ 裝備了 ${item.name} 到 MainHand。`, 'success');
        this.calculateStats();
    }
    
    // 計算最終能力值
    calculateStats() {
        let finalStats = { ...this.stats };
        let totalAttack = 0;

        // 熟練度加成：每 100 點熟練度 +1 STR/DEX (簡化)
        const masteryBonus = Math.floor((this.weaponMastery.SingleHand + this.weaponMastery.TwoHand) / 100);
        finalStats.STR += masteryBonus;
        
        // 裝備加成
        for (const slot in this.equipment) {
            const item = this.equipment[slot];
            if (item) {
                totalAttack += item.attack || 0;
            }
        }
        
        // 更新玩家能力值
        this.currentStats = { ...finalStats, ATK: finalStats.STR + totalAttack, DEF: finalStats.DEF };
        this.maxHP = finalStats.CON * 10;
        
        this.displayStatus();
    }

    // 熟練度提升
    gainMastery(category, amount = 5) {
        // ... (熟練度邏輯與獎勵實作，與先前提供的一致) ...
        const oldLevel = this.masteryLevels[category];
        this.weaponMastery[category] += amount;
        let newLevel = Math.floor(this.weaponMastery[category] / 100) + 1;
        newLevel = Math.min(newLevel, MASTERY_MAX_LEVEL);
        this.masteryLevels[category] = newLevel;

        const categoryName = CONFIG.WEAPON_CATEGORIES[category];
        this.log(`⚔️ ${categoryName} 熟練度 +${amount} (當前等級: Lv.${newLevel})`, 'warning');

        for (let level = oldLevel + 1; level <= newLevel; level++) {
            this.log(`📈 (Lv.${level}) 獲得基礎屬性加成`);
            if (level % 5 === 0 && MASTERY_REWARDS.PASSIVE[level]) {
                const rewardKey = `P${level}`;
                if (!this.masteryRewardsLearned[category].includes(rewardKey)) {
                    this.masteryRewardsLearned[category].push(rewardKey);
                    this.log(`🎉 (Lv.${level}) 獲得特殊被動：${MASTERY_REWARDS.PASSIVE[level]}`, 'success');
                }
            }
            if (level % 10 === 0 && MASTERY_REWARDS.SKILL[level]) {
                const rewardKey = `S${level}`;
                if (!this.masteryRewardsLearned[category].includes(rewardKey)) {
                    this.masteryRewardsLearned[category].push(rewardKey);
                    this.log(`🔥 (Lv.${level}) 解鎖專屬技能：${MASTERY_REWARDS.SKILL[level]}`, 'success');
                }
            }
        }
        this.calculateStats();
    }
    
    // 任務完成
    completeMission(mission) {
        this.missionsCompleted += 1;
        this.money += mission.reward;
        let rewardText = `任務完成: ${mission.name}！獲得 ${mission.reward} 金錢。`;
        if (mission.specialReward) {
            rewardText += ` 🎉 並獲得特殊獎勵：${mission.specialReward}！`;
        }
        this.log(rewardText, 'success');
        
        const targetRank = adventureGuild.getPromotionTarget(this.missionsCompleted);
        if (targetRank) {
             const required = CONFIG.GUILD_RANKS[targetRank];
             const remaining = required - this.missionsCompleted;
             if(remaining === 0) {
                 this.log(`🌟 您可以參加晉級到 ${targetRank} 級的考核了！`, 'warning');
             } else {
                 this.log(`距離晉級考核到 ${targetRank} 級，還差 ${remaining} 個任務。`);
             }
        }
        this.calculateStats();
    }

    // 晉級
    promote() {
        const targetRank = adventureGuild.getPromotionTarget(this.missionsCompleted);
        if (targetRank && CONFIG.GUILD_RANKS[targetRank] <= this.missionsCompleted) {
            this.guildRank = targetRank;
            this.log(`🥇 晉級考核成功！您現在是 ${this.guildRank} 級冒險者！`, 'success');
        } else {
            this.log(`❌ 任務數不足 (${this.missionsCompleted} 個)，無法晉級。`, 'error');
        }
        this.calculateStats();
    }

    // 寶箱探索
    findChest(mapId, chestId) {
        const map = MAP_DATA[mapId];
        const chest = map.chests.find(c => c.id === chestId);
        
        if (this.openedChests[mapId] && this.openedChests[mapId].includes(chestId)) {
            this.log(`⚠️ 這個寶箱 (${chest.name}) 已經被您開啟過了。`, 'warning');
            return;
        }

        const reward = generateChestReward(chest.obscurity);
        this.money += reward.money;
        this.totalChestsFound += 1;
        
        if (!this.openedChests[mapId]) this.openedChests[mapId] = [];
        this.openedChests[mapId].push(chestId);
        
        this.log(`*** 尋獲 ${reward.tierName} (${chest.name}) ***`);
        this.log(`💰 獲得金錢: ${reward.money} 元，物品: ${reward.item.name}`, 'warning');
        
        this.checkChestAchievement(mapId, map.maxChests);
        this.calculateStats();
    }

    checkChestAchievement(mapId, maxChests) {
        const foundCount = this.openedChests[mapId]?.length || 0;
        this.log(`🔎 [探索進度]: ${mapId} (${foundCount}/${maxChests}) 寶箱已發現。`);
        if (foundCount === maxChests) {
            this.log(`🏆 **恭喜！** 您完成了 ${mapId} 的 [全寶箱探索成就]！`, 'success');
        }
    }

    isAlive() {
        return this.currentHP > 0;
    }
}


// --- 商店類別 (Shop Class) ---
class Shop {
    constructor(name, inventory) {
        this.name = name;
        this.inventory = inventory;
    }

    getSellingPrice(originalPrice) {
        const sellingRate = 0.75; 
        return Math.floor(originalPrice * sellingRate);
    }
    
    transact(player, item, action) {
        const originalPrice = item.price;
        const itemName = item.name;
        
        if (action === 'buy') {
            const price = originalPrice;
            if (player.money >= price) {
                player.money -= price;
                player.equip(item); 
                player.log(`🛒 買入 ${itemName}，花費 ${price} 元。`, 'success');
            } else {
                player.log(`❌ 金錢不足！購買 ${itemName} 失敗。`, 'error');
            }
        } else if (action === 'sell') {
            const price = this.getSellingPrice(originalPrice);
            player.money += price;
            player.log(`💰 賣出物品，獲得 ${price} 元。`, 'success');
        }
    }
}


// --- 公會類別 (Guild Class) ---
class Guild {
    constructor() {
        this.rankTiers = this._initializeRankTiers();
    }

    _initializeRankTiers() {
         return Object.entries(CONFIG.GUILD_RANKS)
            .map(([rank, required]) => ({ rank, required }))
            .sort((a, b) => a.required - b.required);
    }
    
    getMainMission(playerRank) {
        const missions = GUILD_MISSIONS[playerRank]?.Main || [];
        const currentMission = missions[0]; 
        if (currentMission) {
            player.log(`📢 (NPC 櫃檯) 主線任務：${currentMission.name}`);
            player.log(`   故事: ${currentMission.lore}`);
        } else {
            player.log(`📢 (NPC 櫃檯) ${playerRank} 級主線已完成，請晉級！`, 'warning');
        }
        return currentMission;
    }

    getSideMissions(playerRank) {
        const sideMissions = GUILD_MISSIONS[playerRank]?.Side || [];
        player.log(`📝 (布告欄) 支線任務清單：`);
        if (sideMissions.length === 0) {
             player.log(`   - 暫無支線任務。`);
             return;
        }
        sideMissions.forEach(m => {
            const rewardText = m.specialReward ? ` (+${m.specialReward})` : '';
            player.log(`   - ${m.name} (獎勵: ${m.reward} 金錢${rewardText})`);
        });
        return sideMissions;
    }
    
    getPromotionTarget(currentMissionsCompleted) {
        const currentRankIndex = this.rankTiers.findIndex(t => t.rank === player.guildRank);
        for (let i = currentRankIndex + 1; i < this.rankTiers.length; i++) {
            const tier = this.rankTiers[i];
            if (currentMissionsCompleted >= tier.required) {
                 return tier.rank;
            }
        }
        return null;
    }
}


// --- 戰鬥核心函數 ---
function startCombat(player, monster) {
    player.log(`\n=== 戰鬥開始: 遭遇 ${monster.name} (Lv.${monster.level}) ===`, 'warning');
    let turn = 1;

    // 確保玩家 HP 不會溢出或為負
    if (player.currentHP <= 0) {
        player.log("💔 玩家生命值過低，無法戰鬥！請先恢復。", 'error');
        return;
    }

    // 簡化戰鬥循環，只模擬關鍵回合
    // 玩家的攻擊力使用計算後的 currentStats.ATK
    const playerATK = player.currentStats.ATK || player.stats.STR * 2; 

    while (player.isAlive() && monster.isAlive() && turn <= 10) { 
        // 1. 狀態效果結算 (回合開始)
        if (player.statusEffects.Poison > 0) {
            const poisonDmg = Math.floor(player.maxHP * 0.05);
            player.currentHP -= poisonDmg;
            player.statusEffects.Poison--;
            player.log(`🧪 中毒持續傷害 ${poisonDmg} 點。剩餘 ${player.statusEffects.Poison} 回合。`);
        }
        if (!player.isAlive()) { break; }
        
        // 2. 玩家回合
        const playerDmg = Math.max(1, playerATK - monster.stats.DEF);
        monster.currentHP -= playerDmg;
        player.log(`💪 玩家對 ${monster.name} 造成 ${playerDmg} 傷害。`);

        if (!monster.isAlive()) { break; }

        // 3. 怪物回合
        let monsterDmg = Math.max(1, monster.stats.ATK - player.currentStats.DEF);
        
        if (monster.id === "RottingZombie" && Math.random() < 0.5) {
            player.statusEffects.Poison = 3;
            player.log(`💀 ${monster.name} 使出毒爪！玩家中毒 3 回合！`);
        }

        player.currentHP -= monsterDmg;
        player.log(`⚔️ ${monster.name} 對玩家造成 ${monsterDmg} 傷害。`);

        turn++;
    }
    
    // 4. 戰鬥結果
    if (player.isAlive()) {
        player.log(`\n🎉 恭喜！您擊敗了 ${monster.name}！`, 'success');
        monster.loot.forEach(loot => {
            if (loot.type === "money") {
                player.money += loot.amount;
                player.log(`💰 獲得 ${loot.amount} 金錢。`);
            }
        });
        // 戰鬥後給予熟練度獎勵
        player.gainMastery("SingleHand", 50); 

    } else {
        player.log(`\n💔 戰鬥失敗... 英雄倒下了。`, 'error');
        player.currentHP = Math.max(1, player.maxHP * 0.1); // 戰敗不完全死亡，留 10% HP
    }
    
    player.calculateStats();
}


// ====================================================================
// --- 遊戲初始化與 DOM 綁定 ---
// ====================================================================

// 1. 初始化物件
const adventureGuild = new Guild(); 
const player = new Player("傳奇英雄");
const shopInventory = [
    generateItemPrice("銅製匕首", 1, "Common", "SingleHand", "MainHand"),
    generateItemPrice("精鐵盾牌", 2, "Uncommon", "Shield", "OffHand"),
    generateItemPrice("新手布甲", 1, "Common", "防具", "Body"),
];
const villageShop = new Shop("村莊雜貨店", shopInventory);

// 2. DOM 綁定
document.addEventListener('DOMContentLoaded', () => {
    
    player.calculateStats(); // 初始化狀態顯示
    player.log("--- 遊戲開始：歡迎來到冒險者村莊 ---");

    // 商店區
    document.getElementById('buy-button').onclick = () => villageShop.transact(player, shopInventory[0], 'buy');
    document.getElementById('sell-button').onclick = () => villageShop.transact(player, shopInventory[2], 'sell');

    // 公會區
    document.getElementById('main-mission-info').onclick = () => adventureGuild.getMainMission(player.guildRank);
    document.getElementById('complete-main-mission').onclick = () => player.completeMission(GUILD_MISSIONS["F"].Main[0]);
    document.getElementById('side-mission-info').onclick = () => adventureGuild.getSideMissions(player.guildRank);
    document.getElementById('complete-side-mission').onclick = () => player.completeMission(GUILD_MISSIONS["F"].Side[0]);
    document.getElementById('promote-button').onclick = () => player.promote();

    // 探索區
    const CURRENT_MAP = "ForestMap";
    document.getElementById('find-chest-1').onclick = () => player.findChest(CURRENT_MAP, 1);
    document.getElementById('find-chest-3').onclick = () => player.findChest(CURRENT_MAP, 3);
    
    // 熟練度訓練場
    document.getElementById('train-single-hand-100').onclick = () => player.gainMastery("SingleHand", 100);
    document.getElementById('train-single-hand-900').onclick = () => player.gainMastery("SingleHand", 900);

    // 戰鬥區
    document.getElementById('fight-zombie').onclick = () => startCombat(player, new Monster("RottingZombie"));
    document.getElementById('fight-skeleton').onclick = () => startCombat(player, new Monster("SkeletonWarrior"));
});