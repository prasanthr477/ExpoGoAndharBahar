import React, { useState, useEffect, useCallback, useRef } from "react";
import { View, Text, TouchableOpacity, ScrollView, Alert } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Shuffle, RotateCcw, Crown } from "lucide-react-native";

// Card suits and values
const SUITS = ["♠", "♥", "♦", "♣"];
const VALUES = [
  "A",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
];

// Create a deck of cards
const createDeck = () => {
  const deck = [];
  SUITS.forEach((suit) => {
    VALUES.forEach((value) => {
      deck.push({ suit, value, id: `${value}${suit}` });
    });
  });
  return deck;
};

// Shuffle deck using Fisher-Yates algorithm
const shuffleDeck = (deck) => {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// Card component
const Card = ({ card, style, isJoker = false }) => {
  const isRed = card.suit === "♥" || card.suit === "♦";

  return (
    <View
      style={[
        {
          width: 60,
          height: 84,
          backgroundColor: "#fff",
          borderRadius: 8,
          borderWidth: 2,
          borderColor: isJoker ? "#FFD700" : "#333",
          justifyContent: "center",
          alignItems: "center",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.3,
          shadowRadius: 4,
          elevation: 5,
        },
        style,
      ]}
    >
      <Text
        style={{
          fontSize: 12,
          fontWeight: "bold",
          color: isRed ? "#DC2626" : "#000",
          textAlign: "center",
        }}
      >
        {card.value}
      </Text>
      <Text
        style={{
          fontSize: 20,
          color: isRed ? "#DC2626" : "#000",
          marginTop: -2,
        }}
      >
        {card.suit}
      </Text>
      {isJoker && (
        <View
          style={{
            position: "absolute",
            top: -8,
            right: -8,
            backgroundColor: "#FFD700",
            borderRadius: 10,
            width: 20,
            height: 20,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Crown size={12} color="#000" />
        </View>
      )}
    </View>
  );
};

export default function GhostAndarBahar() {
  const insets = useSafeAreaInsets();
  const timeoutRef = useRef(null);
  const andarScrollRef = useRef(null);
  const baharScrollRef = useRef(null);

  // Game state
  const [balance, setBalance] = useState(2000000); // 20 lakhs
  const [deck, setDeck] = useState([]);
  const [jokerCard, setJokerCard] = useState(null);
  const [andarCards, setAndarCards] = useState([]);
  const [baharCards, setBaharCards] = useState([]);
  const [currentBet, setCurrentBet] = useState(0);
  const [betSide, setBetSide] = useState(null); // 'andar' or 'bahar'
  const [multiplier, setMultiplier] = useState(1);
  const [gameActive, setGameActive] = useState(false);
  const [gameHistory, setGameHistory] = useState([]);
  const [isDealing, setIsDealing] = useState(false);
  const [deckIndex, setDeckIndex] = useState(0);
  const [nextSide, setNextSide] = useState("andar"); // Andar starts first in traditional game

  // Refs to store current values
  const currentStateRef = useRef({
    deck: [],
    deckIndex: 0,
    nextSide: "andar",
    jokerCard: null,
    betSide: null,
    currentBet: 0,
    multiplier: 1,
  });

  // Update refs whenever state changes
  useEffect(() => {
    currentStateRef.current = {
      deck,
      deckIndex,
      nextSide,
      jokerCard,
      betSide,
      currentBet,
      multiplier,
    };
  }, [deck, deckIndex, nextSide, jokerCard, betSide, currentBet, multiplier]);

  const BET_AMOUNTS = [100, 1000, 10000, 100000];
  const MULTIPLIERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  // Clear any timeouts
  const clearGameTimeout = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  // Initialize game
  const initializeGame = useCallback(() => {
    clearGameTimeout();
    const newDeck = shuffleDeck(createDeck());
    setDeck(newDeck);
    setJokerCard(newDeck[0]);
    setAndarCards([]);
    setBaharCards([]);
    setDeckIndex(1);
    setNextSide("andar");
    setGameActive(false);
    setIsDealing(false);
  }, [clearGameTimeout]);

  useEffect(() => {
    initializeGame();
    return () => clearGameTimeout();
  }, [initializeGame, clearGameTimeout]);

  // Reset entire game
  const resetGame = () => {
    Alert.alert(
      "Reset Game",
      "Are you sure you want to reset the entire game? This will restore your balance to 20 lakhs.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          onPress: () => {
            // IMMEDIATELY stop all operations
            clearGameTimeout();

            // Reset all state
            setBalance(2000000);
            setCurrentBet(0);
            setBetSide(null);
            setMultiplier(1);
            setGameHistory([]);
            setGameActive(false);
            setIsDealing(false);

            // Initialize new game
            const newDeck = shuffleDeck(createDeck());
            setDeck(newDeck);
            setJokerCard(newDeck[0]);
            setAndarCards([]);
            setBaharCards([]);
            setDeckIndex(1);
            setNextSide("andar");
          },
        },
      ],
    );
  };

  // Place bet
  const placeBet = (side) => {
    if (currentBet === 0) {
      Alert.alert("Error", "Please select a bet amount first");
      return;
    }
    if (currentBet > balance) {
      Alert.alert("Error", "Insufficient balance");
      return;
    }
    if (gameActive) {
      Alert.alert("Error", "Game is already in progress");
      return;
    }

    setBetSide(side);
    setBalance((prev) => prev - currentBet);
    setGameActive(true);
    startDealing();
  };

  // Start dealing cards
  const startDealing = () => {
    setIsDealing(true);
    setNextSide("andar"); // Always start with andar
    dealNextCard();
  };

  // Deal next card
  const dealNextCard = useCallback(() => {
    const {
      deck: currentDeck,
      deckIndex: currentDeckIndex,
      nextSide: currentNextSide,
      jokerCard: currentJokerCard,
      betSide: currentBetSide,
      currentBet: currentCurrentBet,
      multiplier: currentMultiplier,
    } = currentStateRef.current;

    // Check if deck needs reshuffling
    if (currentDeckIndex >= currentDeck.length) {
      const newDeck = shuffleDeck(createDeck());
      const newJokerCard = newDeck[0];

      timeoutRef.current = setTimeout(() => {
        setDeck(newDeck);
        setJokerCard(newJokerCard);
        setDeckIndex(1);
        setNextSide("andar");
        dealNextCard();
      }, 500);
      return;
    }

    const card = currentDeck[currentDeckIndex];
    const currentSide = currentNextSide;

    timeoutRef.current = setTimeout(() => {
      // Add the card to the appropriate side
      if (currentSide === "andar") {
        setAndarCards((prev) => [...prev, card]);
      } else {
        setBaharCards((prev) => [...prev, card]);
      }

      // Check if card matches joker
      if (card.value === currentJokerCard?.value) {
        // Game ends
        const winningSide = currentSide;
        const playerWon = currentBetSide === winningSide;

        setGameHistory((prev) => [
          ...prev,
          winningSide === "andar" ? "A" : "B",
        ]);

        if (playerWon) {
          const winAmount = currentCurrentBet * currentMultiplier;
          setBalance((prev) => prev + winAmount);
          Alert.alert(
            "Congratulations!",
            `You won ₹${winAmount.toLocaleString()}!`,
          );
        } else {
          Alert.alert(
            "Better luck next time!",
            `${winningSide === "andar" ? "Andar" : "Bahar"} won this round.`,
          );
        }

        setGameActive(false);
        setIsDealing(false);
        setCurrentBet(0);
        setBetSide(null);

        // Reset for next game after delay
        timeoutRef.current = setTimeout(() => {
          initializeGame();
        }, 2000);
      } else {
        // Continue dealing - update index and alternate side
        setDeckIndex(currentDeckIndex + 1);
        setNextSide(currentNextSide === "andar" ? "bahar" : "andar");

        // Continue dealing after delay
        timeoutRef.current = setTimeout(() => {
          dealNextCard();
        }, 1000);
      }
    }, 500);
  }, [initializeGame]);

  const formatBalance = (amount) => {
    if (amount >= 100000) {
      return `₹${(amount / 100000).toFixed(1)}L`;
    }
    return `₹${amount.toLocaleString()}`;
  };

  // Auto-scroll to latest card when new cards are added
  useEffect(() => {
    if (andarCards.length > 0 && andarScrollRef.current) {
      // Small delay to ensure the card is rendered before scrolling
      setTimeout(() => {
        andarScrollRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [andarCards]);

  useEffect(() => {
    if (baharCards.length > 0 && baharScrollRef.current) {
      // Small delay to ensure the card is rendered before scrolling
      setTimeout(() => {
        baharScrollRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [baharCards]);

  return (
    <View
      style={{ flex: 1, backgroundColor: "#0F172A", paddingTop: insets.top }}
    >
      <StatusBar style="light" />

      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          padding: 20,
          borderBottomWidth: 1,
          borderBottomColor: "#334155",
        }}
      >
        <View>
          <Text style={{ color: "#F1F5F9", fontSize: 24, fontWeight: "bold" }}>
            👻 GHOST
          </Text>
          <Text style={{ color: "#94A3B8", fontSize: 14 }}>Andar Bahar</Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={{ color: "#10B981", fontSize: 18, fontWeight: "bold" }}>
            {formatBalance(balance)}
          </Text>
          <TouchableOpacity
            onPress={resetGame}
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: "#EF4444",
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 6,
              marginTop: 4,
            }}
          >
            <RotateCcw size={14} color="#fff" />
            <Text style={{ color: "#fff", marginLeft: 4, fontSize: 12 }}>
              Reset
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        {/* Joker Card */}
        <View style={{ alignItems: "center", padding: 20 }}>
          <Text style={{ color: "#F1F5F9", fontSize: 16, marginBottom: 10 }}>
            Joker Card
          </Text>
          {jokerCard && <Card card={jokerCard} isJoker={true} />}
        </View>

        {/* Game Area */}
        <View style={{ paddingHorizontal: 20 }}>
          {/* Andar Side */}
          <View style={{ marginBottom: 20 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 10,
              }}
            >
              <Text
                style={{ color: "#F1F5F9", fontSize: 18, fontWeight: "bold" }}
              >
                ANDAR
              </Text>
              {betSide === "andar" && (
                <View
                  style={{
                    backgroundColor: "#10B981",
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 4,
                  }}
                >
                  <Text style={{ color: "#fff", fontSize: 12 }}>
                    Bet: {formatBalance(currentBet)} × {multiplier}
                  </Text>
                </View>
              )}
            </View>
            <View
              style={{
                minHeight: 100,
                backgroundColor: "#1E293B",
                borderRadius: 12,
                padding: 15,
                borderWidth: betSide === "andar" ? 2 : 1,
                borderColor: betSide === "andar" ? "#10B981" : "#334155",
              }}
            >
              <ScrollView
                ref={andarScrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingRight: 20 }}
              >
                <View style={{ flexDirection: "row", gap: -20 }}>
                  {andarCards.map((card, index) => (
                    <Card
                      key={`andar-${index}-${card.id}`}
                      card={card}
                      style={{
                        marginLeft: index > 0 ? 0 : 0,
                        zIndex: andarCards.length - index,
                      }}
                    />
                  ))}
                </View>
              </ScrollView>
            </View>
            {!gameActive && (
              <TouchableOpacity
                onPress={() => placeBet("andar")}
                style={{
                  backgroundColor: "#3B82F6",
                  padding: 12,
                  borderRadius: 8,
                  marginTop: 8,
                  alignItems: "center",
                }}
              >
                <Text style={{ color: "#fff", fontWeight: "bold" }}>
                  Bet on Andar
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Bahar Side */}
          <View style={{ marginBottom: 20 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 10,
              }}
            >
              <Text
                style={{ color: "#F1F5F9", fontSize: 18, fontWeight: "bold" }}
              >
                BAHAR
              </Text>
              {betSide === "bahar" && (
                <View
                  style={{
                    backgroundColor: "#10B981",
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 4,
                  }}
                >
                  <Text style={{ color: "#fff", fontSize: 12 }}>
                    Bet: {formatBalance(currentBet)} × {multiplier}
                  </Text>
                </View>
              )}
            </View>
            <View
              style={{
                minHeight: 100,
                backgroundColor: "#1E293B",
                borderRadius: 12,
                padding: 15,
                borderWidth: betSide === "bahar" ? 2 : 1,
                borderColor: betSide === "bahar" ? "#10B981" : "#334155",
              }}
            >
              <ScrollView
                ref={baharScrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingRight: 20 }}
              >
                <View style={{ flexDirection: "row", gap: -20 }}>
                  {baharCards.map((card, index) => (
                    <Card
                      key={`bahar-${index}-${card.id}`}
                      card={card}
                      style={{
                        marginLeft: index > 0 ? 0 : 0,
                        zIndex: baharCards.length - index,
                      }}
                    />
                  ))}
                </View>
              </ScrollView>
            </View>
            {!gameActive && (
              <TouchableOpacity
                onPress={() => placeBet("bahar")}
                style={{
                  backgroundColor: "#EF4444",
                  padding: 12,
                  borderRadius: 8,
                  marginTop: 8,
                  alignItems: "center",
                }}
              >
                <Text style={{ color: "#fff", fontWeight: "bold" }}>
                  Bet on Bahar
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Betting Controls */}
        {!gameActive && (
          <View style={{ padding: 20 }}>
            {/* Bet Amounts */}
            <Text style={{ color: "#F1F5F9", fontSize: 16, marginBottom: 10 }}>
              Bet Amount
            </Text>
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: 8,
                marginBottom: 20,
              }}
            >
              {BET_AMOUNTS.map((amount) => (
                <TouchableOpacity
                  key={amount}
                  onPress={() => setCurrentBet(amount)}
                  style={{
                    backgroundColor:
                      currentBet === amount ? "#10B981" : "#374151",
                    paddingHorizontal: 16,
                    paddingVertical: 8,
                    borderRadius: 6,
                    minWidth: 60,
                    alignItems: "center",
                  }}
                >
                  <Text
                    style={{
                      color: "#fff",
                      fontWeight: currentBet === amount ? "bold" : "normal",
                    }}
                  >
                    {formatBalance(amount)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Multipliers */}
            <Text style={{ color: "#F1F5F9", fontSize: 16, marginBottom: 10 }}>
              Multiplier
            </Text>
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: 8,
                marginBottom: 20,
              }}
            >
              {MULTIPLIERS.map((mult) => (
                <TouchableOpacity
                  key={mult}
                  onPress={() => setMultiplier(mult)}
                  style={{
                    backgroundColor:
                      multiplier === mult ? "#F59E0B" : "#374151",
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 6,
                    minWidth: 40,
                    alignItems: "center",
                  }}
                >
                  <Text
                    style={{
                      color: "#fff",
                      fontWeight: multiplier === mult ? "bold" : "normal",
                    }}
                  >
                    {mult}x
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Game Status */}
        {isDealing && (
          <View style={{ alignItems: "center", padding: 20 }}>
            <View
              style={{
                backgroundColor: "#1E293B",
                paddingHorizontal: 20,
                paddingVertical: 10,
                borderRadius: 8,
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              <Shuffle size={20} color="#10B981" />
              <Text style={{ color: "#10B981", marginLeft: 8, fontSize: 16 }}>
                Dealing cards...
              </Text>
            </View>
          </View>
        )}

        {/* Game History */}
        {gameHistory.length > 0 && (
          <View style={{ padding: 20 }}>
            <Text style={{ color: "#F1F5F9", fontSize: 16, marginBottom: 10 }}>
              Game History
            </Text>
            <View
              style={{
                backgroundColor: "#1E293B",
                borderRadius: 8,
                padding: 15,
              }}
            >
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {gameHistory.map((result, index) => (
                    <View
                      key={index}
                      style={{
                        backgroundColor: result === "A" ? "#3B82F6" : "#EF4444",
                        width: 30,
                        height: 30,
                        borderRadius: 15,
                        justifyContent: "center",
                        alignItems: "center",
                      }}
                    >
                      <Text style={{ color: "#fff", fontWeight: "bold" }}>
                        {result}
                      </Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
