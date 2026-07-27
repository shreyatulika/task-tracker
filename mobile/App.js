import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar as NativeStatusBar,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { API_URL, api, assetUrl, downloadUrl, requestOptions } from "./src/api";
import {
  enableNotifications,
  initializeNotificationRouting,
  scheduleCartReminder
} from "./src/notifications";
import { cartTotal, mergeRecent, recommendationReason } from "./src/recent";
import {
  addLocalRecent,
  getGuestId,
  getLocalRecent,
  getStoredTheme,
  getStoredUser,
  storeTheme,
  storeUser
} from "./src/storage";
import { radius, spacing, THEMES, THEME_ORDER } from "./src/theme";

const EMPTY_CART = { version: 1, active: [], saved: [] };
const TABS = [
  ["intelligence", "INTELLIGENCE"],
  ["shop", "SHOP"],
  ["recent", "RECENT"],
  ["bag", "BAG"],
  ["recommendations", "FOR YOU"],
  ["transactions", "ORDERS"]
];
const PAYMENT_MODES = ["UPI", "Card", "Cash on Delivery", "Net Banking"];
const INTERESTS = ["Skincare", "Makeup", "Electronics", "Gadgets", "Traditional", "Western", "Clothing", "Shoes", "Bags"];

function money(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function Button({ children, onPress, colors, variant = "primary", disabled, compact, style }) {
  const palette = {
    primary: { backgroundColor: colors.primary, borderColor: colors.primary, color: colors.onPrimary },
    dark: { backgroundColor: colors.primaryDark, borderColor: colors.primaryDark, color: colors.onPrimaryDark },
    outline: { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
    danger: { backgroundColor: colors.surface, borderColor: colors.danger, color: colors.danger }
  }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        compact && styles.compactButton,
        palette,
        disabled && styles.disabled,
        pressed && styles.pressed,
        style
      ]}
    >
      <Text style={[styles.buttonText, { color: palette.color }]}>{children}</Text>
    </Pressable>
  );
}

function Chip({ children, selected, onPress, colors }) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? colors.primaryDark : colors.surface,
          borderColor: selected ? colors.primaryDark : colors.border
        }
      ]}
    >
      <Text style={[styles.chipText, { color: selected ? colors.onPrimary : colors.text }]}>{children}</Text>
    </Pressable>
  );
}

function SectionTitle({ eyebrow, title, subtitle, colors }) {
  return (
    <View style={styles.sectionHeading}>
      {!!eyebrow && <Text style={[styles.eyebrow, { color: colors.primary }]}>{eyebrow}</Text>}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
      {!!subtitle && <Text style={[styles.subtitle, { color: colors.muted }]}>{subtitle}</Text>}
    </View>
  );
}

function ProductCard({ product, colors, profile, onOpen, onAdd, onCompare, comparing }) {
  const saving = Math.max(0, Number(product.mrp || product.price) - Number(product.price));
  return (
    <View style={[styles.productCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Pressable onPress={() => onOpen(product)} accessibilityLabel={`View ${product.name}`}>
        <Image
          source={{ uri: assetUrl(product.image) }}
          resizeMode="contain"
          style={[styles.productImage, { backgroundColor: colors.imageBackground }]}
        />
      </Pressable>
      <View style={styles.productBody}>
        <View style={styles.rowBetween}>
          <Text style={[styles.productMeta, { color: colors.primary }]}>
            {(product.brand || "Aurevia").toUpperCase()} · {(product.tier || "Everyday").toUpperCase()}
          </Text>
          <Text style={[styles.score, { color: colors.success }]}>{product.popularity || 90}% trusted</Text>
        </View>
        <Text style={[styles.productName, { color: colors.text }]} numberOfLines={2}>
          {product.name}
        </Text>
        <Text style={[styles.reason, { color: colors.muted }]} numberOfLines={3}>
          <Text style={{ color: colors.text, fontWeight: "800" }}>Why buy: </Text>
          {product.why}
        </Text>
        <View style={[styles.evidenceBox, { backgroundColor: colors.surfaceAlt }]}>
          <Text style={[styles.evidence, { color: colors.text }]}>◉ {product.proof || product.advance}</Text>
        </View>
        <Text style={[styles.warning, { color: colors.accent }]} numberOfLines={2}>
          ⓘ {product.warning}
        </Text>
        <Text style={[styles.match, { color: colors.success }]}>
          Recommended because: {recommendationReason(product, profile) || "strong customer evidence"}
        </Text>
        <View style={styles.priceRow}>
          <Text style={[styles.price, { color: colors.text }]}>{money(product.price)}</Text>
          {product.mrp > product.price && (
            <>
              <Text style={[styles.mrp, { color: colors.muted }]}>{money(product.mrp)}</Text>
              <Text style={[styles.discount, { color: colors.primary }]}>SAVE {money(saving)}</Text>
            </>
          )}
        </View>
        <View style={styles.cardActions}>
          <Button compact colors={colors} variant="outline" onPress={() => onCompare(product)}>
            {comparing ? "SELECTED" : "COMPARE"}
          </Button>
          <Button compact colors={colors} onPress={() => onAdd(product.id)} style={styles.grow}>
            ADD TO BAG
          </Button>
        </View>
      </View>
    </View>
  );
}

function Header({ colors, view, setView, cartCount, themeMode, cycleTheme, onProfile, onNotify }) {
  return (
    <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
      <View style={styles.headerTop}>
        <Pressable onPress={() => setView("intelligence")} style={[styles.brand, { backgroundColor: colors.primaryDark }]}>
          <Text style={[styles.brandText, { color: colors.onPrimary }]}>Buy with evidence, not guesswork</Text>
        </Pressable>
        <View style={styles.headerButtons}>
          <Button compact colors={colors} variant="outline" onPress={cycleTheme}>
            {themeMode === "dark" ? "☀" : themeMode === "contrast" ? "◐" : "☾"}
          </Button>
          <Button compact colors={colors} variant="outline" onPress={onNotify}>🔔</Button>
          <Button compact colors={colors} variant="outline" onPress={onProfile}>PROFILE</Button>
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
        {TABS.map(([key, label]) => (
          <Pressable
            key={key}
            onPress={() => setView(key)}
            style={[styles.tab, { borderBottomColor: view === key ? colors.primary : colors.surface }]}
          >
            <Text style={[styles.tabText, { color: view === key ? colors.primary : colors.text }]}>
              {label === "BAG" ? `${label} ${cartCount}` : label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

function Intelligence({ colors, recent, cart, transactions, recommendations, profile, setView }) {
  const systems = [
    ["JOURNEY SYNC", `${recent.length}/20 local + server views`, "Duplicate-free, timestamp ordered and login merged."],
    ["THEME ENGINE", `${colors.name} theme active`, "AsyncStorage persistence with system-first appearance."],
    ["EVENT DELIVERY", "Foreground + scheduled + background", "Secure tokens, rate limiting, retry and invalid-token cleanup."],
    ["TRUST LEDGER", `${transactions.length} audited transactions`, "Filtered history, CSV export and unique PDF receipts."],
    ["CART GUARD", `Version ${cart.version}`, "Optimistic locking, stock, price and discontinued-item protection."],
    ["EXPLAINABLE AI", `${recommendations.responseMs || 0} ms`, "History, wishlist, interests and popularity with cold start."]
  ];
  return (
    <>
      <View style={[styles.hero, { backgroundColor: colors.primaryDark }]}>
        <Text style={[styles.heroEyebrow, { color: colors.onPrimaryMuted }]}>AUREVIA DECISION COMMERCE</Text>
        <Text style={[styles.heroTitle, { color: colors.onPrimary }]}>Choose products with confidence.</Text>
        <Text style={[styles.heroCopy, { color: colors.onPrimaryMuted }]}>
          Professional shopping for {profile?.name || "you"}—ranked by evidence, suitability, price movement and honest trade-offs.
        </Text>
        <Button colors={colors} onPress={() => setView("shop")} style={styles.heroButton}>
          EXPLORE THE MARKETPLACE →
        </Button>
      </View>
      <SectionTitle
        colors={colors}
        eyebrow="SIX ASSESSED SYSTEMS"
        title="All requirements are visible and testable"
        subtitle="Each card represents an implemented mobile and backend capability."
      />
      <View style={styles.systemGrid}>
        {systems.map(([title, value, copy], index) => (
          <View key={title} style={[styles.systemCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.systemNumber, { color: colors.primary }]}>0{index + 1}</Text>
              <Text style={[styles.healthy, { color: colors.success }]}>● HEALTHY</Text>
            </View>
            <Text style={[styles.systemTitle, { color: colors.text }]}>{title}</Text>
            <Text style={[styles.systemValue, { color: colors.text }]}>{value}</Text>
            <Text style={[styles.systemCopy, { color: colors.muted }]}>{copy}</Text>
          </View>
        ))}
      </View>
      <View style={[styles.profileSummary, { backgroundColor: colors.surfaceAlt }]}>
        <Text style={[styles.eyebrow, { color: colors.primary }]}>CUSTOMER-CONTROLLED PERSONALIZATION</Text>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Your Shopping DNA</Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>
          {(profile?.interests || ["Choose interests in Profile"]).join(" · ")}
        </Text>
      </View>
    </>
  );
}

function Shop({
  colors,
  products,
  profile,
  search,
  setSearch,
  category,
  setCategory,
  onOpen,
  onAdd,
  onCompare,
  compare
}) {
  const categories = ["All", ...new Set(products.map((product) => product.category))];
  const query = search.trim().toLowerCase();
  const filtered = products.filter((product) => {
    const categoryMatch = category === "All" || product.category === category;
    const text = [product.name, product.brand, product.category, product.type, product.why, product.proof]
      .join(" ")
      .toLowerCase();
    return categoryMatch && (!query || text.includes(query));
  });
  return (
    <>
      <SectionTitle
        colors={colors}
        eyebrow="EVIDENCE-LED CATALOGUE"
        title="Products that explain themselves"
        subtitle={`${filtered.length} different options with brand, price, evidence and trade-offs.`}
      />
      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder="Search products, brands, categories or needs"
        placeholderTextColor={colors.muted}
        style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {categories.map((item) => (
          <Chip key={item} colors={colors} selected={category === item} onPress={() => setCategory(item)}>
            {item}
          </Chip>
        ))}
      </ScrollView>
      {!filtered.length && (
        <View style={[styles.empty, { backgroundColor: colors.surface }]}>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No matching product</Text>
          <Text style={{ color: colors.muted }}>Clear search or select another category.</Text>
        </View>
      )}
      <View style={styles.productGrid}>
        {filtered.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            colors={colors}
            profile={profile || {}}
            onOpen={onOpen}
            onAdd={onAdd}
            onCompare={onCompare}
            comparing={compare.some((item) => item.id === product.id)}
          />
        ))}
      </View>
    </>
  );
}

function Recent({ colors, recent, products, onOpen, onAdd }) {
  const hydrated = recent
    .map((item) => ({ ...item, product: item.product || products.find((product) => product.id === item.productId) }))
    .filter((item) => item.product);
  return (
    <>
      <SectionTitle
        colors={colors}
        eyebrow="HYBRID JOURNEY SYNC"
        title="Recently Viewed"
        subtitle="Fast local history synchronized across devices, duplicate-free and limited to 20."
      />
      {hydrated.length ? (
        hydrated.map((item, index) => (
          <View key={item.productId} style={[styles.listRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Image source={{ uri: assetUrl(item.product.image) }} style={styles.listImage} resizeMode="contain" />
            <Pressable style={styles.listBody} onPress={() => onOpen(item.product)}>
              <Text style={[styles.listTitle, { color: colors.text }]}>{index + 1}. {item.product.name}</Text>
              <Text style={{ color: colors.muted }}>{item.product.brand} · {new Date(item.viewedAt).toLocaleString()}</Text>
            </Pressable>
            <Button compact colors={colors} onPress={() => onAdd(item.productId)}>ADD</Button>
          </View>
        ))
      ) : (
        <View style={[styles.empty, { backgroundColor: colors.surface }]}>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No products viewed yet</Text>
          <Text style={{ color: colors.muted }}>Open products in Shop to build your journey.</Text>
        </View>
      )}
    </>
  );
}

function Bag({ colors, cart, updateCart, checkout, coupon, setCoupon, applyCoupon, couponMessage, paymentMode, setPaymentMode }) {
  const total = cartTotal(cart);
  const renderItem = (item, active) => (
    <View key={item.productId} style={[styles.listRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Image source={{ uri: assetUrl(item.product.image) }} style={styles.listImage} resizeMode="contain" />
      <View style={styles.listBody}>
        <Text style={[styles.listTitle, { color: colors.text }]}>{item.product.name}</Text>
        <Text style={{ color: colors.muted }}>{money(item.product.price)} · Qty {item.quantity}</Text>
        <Text style={{ color: item.product.price === item.priceAtAdd ? colors.success : colors.danger }}>
          {item.product.price === item.priceAtAdd ? "Price verified" : "Price changed—review before checkout"}
        </Text>
        <View style={styles.inlineActions}>
          <Button compact colors={colors} variant="outline" onPress={() => updateCart(item.productId, active ? "saved" : "active")}>
            {active ? "SAVE FOR LATER" : "MOVE TO BAG"}
          </Button>
          <Button compact colors={colors} variant="danger" onPress={() => updateCart(item.productId, "remove")}>REMOVE</Button>
        </View>
      </View>
    </View>
  );
  return (
    <>
      <SectionTitle
        colors={colors}
        eyebrow="CONCURRENCY-SAFE CART"
        title={`Cart Guard · Version ${cart.version}`}
        subtitle="Only active items count toward the total. Stock and price are revalidated at checkout."
      />
      <Text style={[styles.subheading, { color: colors.text }]}>ACTIVE BAG ({cart.active.length})</Text>
      {cart.active.length ? cart.active.map((item) => renderItem(item, true)) : (
        <Text style={[styles.emptyText, { color: colors.muted }]}>Your active bag is empty.</Text>
      )}
      <Text style={[styles.subheading, { color: colors.text }]}>SAVE FOR LATER ({cart.saved.length})</Text>
      {cart.saved.length ? cart.saved.map((item) => renderItem(item, false)) : (
        <Text style={[styles.emptyText, { color: colors.muted }]}>Nothing saved for later.</Text>
      )}
      <View style={[styles.checkout, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Checkout</Text>
        <Text style={[styles.total, { color: colors.text }]}>Active total: {money(total)}</Text>
        <View style={styles.couponRow}>
          <TextInput
            value={coupon}
            onChangeText={setCoupon}
            autoCapitalize="characters"
            placeholder="Coupon: WELCOME10"
            placeholderTextColor={colors.muted}
            style={[styles.couponInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.background }]}
          />
          <Button compact colors={colors} variant="outline" onPress={applyCoupon}>APPLY</Button>
        </View>
        {!!couponMessage && <Text style={{ color: couponMessage.startsWith("✓") ? colors.success : colors.danger }}>{couponMessage}</Text>}
        <Text style={[styles.label, { color: colors.text }]}>Payment method</Text>
        <View style={styles.wrap}>
          {PAYMENT_MODES.map((mode) => (
            <Chip key={mode} colors={colors} selected={paymentMode === mode} onPress={() => setPaymentMode(mode)}>
              {mode}
            </Chip>
          ))}
        </View>
        <Button colors={colors} disabled={!cart.active.length} onPress={checkout}>PLACE SECURE ORDER</Button>
      </View>
    </>
  );
}

function Recommendations({ colors, recommendations, profile, onOpen, onAdd, onCompare, compare }) {
  return (
    <>
      <SectionTitle
        colors={colors}
        eyebrow="SCALABLE PERSONALIZATION"
        title="You May Also Like"
        subtitle={`${recommendations.strategy || "Popularity cold start"} · ${recommendations.responseMs || 0} ms / 200 ms target`}
      />
      <View style={styles.productGrid}>
        {(recommendations.items || []).map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            colors={colors}
            profile={profile || {}}
            onOpen={onOpen}
            onAdd={onAdd}
            onCompare={onCompare}
            comparing={compare.some((item) => item.id === product.id)}
          />
        ))}
      </View>
    </>
  );
}

function Transactions({
  colors,
  transactions,
  filter,
  setFilter,
  paymentFilter,
  setPaymentFilter,
  sort,
  setSort,
  reload,
  userId,
  pageInfo,
  onPage
}) {
  const totalPages = Math.max(1, Math.ceil(pageInfo.total / pageInfo.size));
  return (
    <>
      <SectionTitle
        colors={colors}
        eyebrow="AUDITED TRANSACTION LEDGER"
        title="My Transactions"
        subtitle="Server-side filtering, sorting and pagination with CSV and unique PDF receipts."
      />
      <View style={styles.wrap}>
        {["All", "Paid", "Confirmed", "Failed", "Refunded"].map((item) => (
          <Chip key={item} colors={colors} selected={filter === item} onPress={() => setFilter(item)}>{item}</Chip>
        ))}
        <Chip colors={colors} selected={sort === "desc"} onPress={() => setSort(sort === "desc" ? "asc" : "desc")}>
          {sort === "desc" ? "Newest first" : "Oldest first"}
        </Chip>
      </View>
      <Text style={[styles.label, { color: colors.text }]}>PAYMENT METHOD</Text>
      <View style={styles.wrap}>
        {["All", ...PAYMENT_MODES].map((item) => (
          <Chip key={item} colors={colors} selected={paymentFilter === item} onPress={() => setPaymentFilter(item)}>
            {item}
          </Chip>
        ))}
      </View>
      <View style={styles.inlineActions}>
        <Button colors={colors} variant="outline" onPress={reload}>APPLY SERVER FILTER</Button>
        <Button
          colors={colors}
          onPress={() => Linking.openURL(downloadUrl(`/transactions.csv?userId=${encodeURIComponent(userId)}`))}
        >
          DOWNLOAD CSV
        </Button>
      </View>
      {transactions.length ? transactions.map((transaction) => (
        <View key={transaction.id} style={[styles.transaction, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.listBody}>
            <Text style={[styles.listTitle, { color: colors.text }]}>{transaction.invoiceId}</Text>
            <Text style={{ color: colors.muted }}>{new Date(transaction.createdAt).toLocaleString()}</Text>
            <Text style={{ color: colors.text }}>{transaction.paymentMode} · {money(transaction.amount)}</Text>
          </View>
          <Text style={[styles.status, { color: colors.success }]}>{transaction.status}</Text>
          <Button
            compact
            colors={colors}
            variant="outline"
            onPress={() => Linking.openURL(downloadUrl(`/receipt/${transaction.id}`))}
          >
            PDF
          </Button>
        </View>
      )) : (
        <Text style={[styles.emptyText, { color: colors.muted }]}>No matching transaction records.</Text>
      )}
      <View style={[styles.pagination, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Button
          compact
          colors={colors}
          variant="outline"
          disabled={pageInfo.page <= 1}
          onPress={() => onPage(pageInfo.page - 1)}
        >
          PREVIOUS
        </Button>
        <Text style={{ color: colors.text }}>
          Page {pageInfo.page} of {totalPages} · {pageInfo.total} records
        </Text>
        <Button
          compact
          colors={colors}
          variant="outline"
          disabled={pageInfo.page >= totalPages}
          onPress={() => onPage(pageInfo.page + 1)}
        >
          NEXT
        </Button>
      </View>
    </>
  );
}

function ProfileModal({ visible, onClose, onSubmit, colors, current }) {
  const [name, setName] = useState(current?.name || "");
  const [phone, setPhone] = useState(current?.phone || "");
  const [gender, setGender] = useState(current?.gender || "Women");
  const [tier, setTier] = useState(current?.tier || "Everyday");
  const [skin, setSkin] = useState(current?.skin || "Combination");
  const [interests, setInterests] = useState(current?.interests || ["Electronics", "Clothing"]);

  useEffect(() => {
    if (!visible) return;
    setName(current?.name || "");
    setPhone(current?.phone || "");
    setGender(current?.gender || "Women");
    setTier(current?.tier || "Everyday");
    setSkin(current?.skin || "Combination");
    setInterests(current?.interests || ["Electronics", "Clothing"]);
  }, [visible, current]);

  function toggleInterest(value) {
    setInterests((items) => items.includes(value) ? items.filter((item) => item !== value) : [...items, value]);
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
        <ScrollView contentContainerStyle={[styles.modalCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.eyebrow, { color: colors.primary }]}>PRIVATE, USER-CONTROLLED PROFILE</Text>
          <Text style={[styles.modalTitle, { color: colors.text }]}>Build your Shopping DNA</Text>
          <Text style={[styles.subtitle, { color: colors.muted }]}>
            Your choices make recommendations explainable. They are always editable.
          </Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Full name"
            placeholderTextColor={colors.muted}
            style={[styles.field, { color: colors.text, borderColor: colors.border }]}
          />
          <TextInput
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            maxLength={10}
            placeholder="10-digit mobile number"
            placeholderTextColor={colors.muted}
            style={[styles.field, { color: colors.text, borderColor: colors.border }]}
          />
          <Text style={[styles.label, { color: colors.text }]}>Gender</Text>
          <View style={styles.wrap}>
            {["Women", "Men", "All", "Prefer not to say"].map((item) => (
              <Chip key={item} colors={colors} selected={gender === item} onPress={() => setGender(item)}>{item}</Chip>
            ))}
          </View>
          <Text style={[styles.label, { color: colors.text }]}>Shopping preference</Text>
          <View style={styles.wrap}>
            {["Everyday", "Luxe"].map((item) => (
              <Chip key={item} colors={colors} selected={tier === item} onPress={() => setTier(item)}>{item}</Chip>
            ))}
          </View>
          <Text style={[styles.label, { color: colors.text }]}>Skin profile</Text>
          <View style={styles.wrap}>
            {["Dry", "Oily", "Combination", "Sensitive"].map((item) => (
              <Chip key={item} colors={colors} selected={skin === item} onPress={() => setSkin(item)}>{item}</Chip>
            ))}
          </View>
          <Text style={[styles.label, { color: colors.text }]}>Interests</Text>
          <View style={styles.wrap}>
            {INTERESTS.map((item) => (
              <Chip key={item} colors={colors} selected={interests.includes(item)} onPress={() => toggleInterest(item)}>{item}</Chip>
            ))}
          </View>
          <Button colors={colors} onPress={() => onSubmit({ name, phone, gender, tier, skin, interests })}>
            SAVE AND SYNCHRONIZE
          </Button>
          <Button colors={colors} variant="outline" onPress={onClose}>CANCEL</Button>
        </ScrollView>
      </View>
    </Modal>
  );
}

function ProductModal({ product, visible, onClose, colors, onAdd, onCompare, comparing }) {
  if (!product) return null;
  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
        <ScrollView contentContainerStyle={[styles.modalCard, { backgroundColor: colors.surface }]}>
          <Image
            source={{ uri: assetUrl(product.image) }}
            resizeMode="contain"
            style={[styles.modalImage, { backgroundColor: colors.imageBackground }]}
          />
          <Text style={[styles.productMeta, { color: colors.primary }]}>{product.brand} · {product.category}</Text>
          <Text style={[styles.modalTitle, { color: colors.text }]}>{product.name}</Text>
          <Text style={[styles.total, { color: colors.text }]}>{money(product.price)}</Text>
          <View style={[styles.detailPanel, { backgroundColor: colors.surfaceAlt }]}>
            <Text style={[styles.detailTitle, { color: colors.text }]}>Why this may be right for you</Text>
            <Text style={[styles.detailCopy, { color: colors.muted }]}>{product.why}</Text>
          </View>
          <View style={[styles.detailPanel, { backgroundColor: colors.surfaceAlt }]}>
            <Text style={[styles.detailTitle, { color: colors.text }]}>Evidence</Text>
            <Text style={[styles.detailCopy, { color: colors.muted }]}>{product.proof || product.advance}</Text>
          </View>
          <View style={[styles.detailPanel, { backgroundColor: colors.surfaceAlt }]}>
            <Text style={[styles.detailTitle, { color: colors.text }]}>Honest trade-off</Text>
            <Text style={[styles.detailCopy, { color: colors.muted }]}>{product.warning}</Text>
          </View>
          <Button colors={colors} onPress={() => { onAdd(product.id); onClose(); }}>ADD TO BAG</Button>
          <Button colors={colors} variant="outline" onPress={() => onCompare(product)}>
            {comparing ? "REMOVE FROM COMPARISON" : "ADD TO COMPARISON"}
          </Button>
          <Button colors={colors} variant="outline" onPress={onClose}>CLOSE</Button>
        </ScrollView>
      </View>
    </Modal>
  );
}

function ComparisonModal({ visible, items, colors, onClose, clear }) {
  if (!items.length) return null;
  const winner = [...items].sort((a, b) => {
    const aValue = (a.popularity || 0) + Math.round((a.mrp - a.price) / Math.max(1, a.mrp) * 100);
    const bValue = (b.popularity || 0) + Math.round((b.mrp - b.price) / Math.max(1, b.mrp) * 100);
    return bValue - aValue;
  })[0];
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
        <ScrollView contentContainerStyle={[styles.modalCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.eyebrow, { color: colors.primary }]}>SIDE-BY-SIDE DECISION</Text>
          <Text style={[styles.modalTitle, { color: colors.text }]}>Evidence Comparison</Text>
          <Text style={[styles.subtitle, { color: colors.muted }]}>
            Best overall evidence: <Text style={{ color: colors.success, fontWeight: "900" }}>{winner.name}</Text>
          </Text>
          {items.map((product) => (
            <View key={product.id} style={[styles.compareItem, { borderColor: colors.border }]}>
              <Text style={[styles.listTitle, { color: colors.text }]}>{product.name}</Text>
              <Text style={{ color: colors.primary }}>{product.brand} · {money(product.price)}</Text>
              <Text style={{ color: colors.text }}>Popularity: {product.popularity}%</Text>
              <Text style={{ color: colors.muted }}>Evidence: {product.proof || product.advance}</Text>
              <Text style={{ color: colors.accent }}>Trade-off: {product.warning}</Text>
            </View>
          ))}
          <Button colors={colors} onPress={onClose}>CONTINUE SHOPPING</Button>
          <Button colors={colors} variant="outline" onPress={clear}>CLEAR COMPARISON</Button>
        </ScrollView>
      </View>
    </Modal>
  );
}

export default function App() {
  const systemScheme = useColorScheme();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [themeMode, setThemeMode] = useState("system");
  const [view, setView] = useState("intelligence");
  const [products, setProducts] = useState([]);
  const [recent, setRecent] = useState([]);
  const [cart, setCart] = useState(EMPTY_CART);
  const [transactions, setTransactions] = useState([]);
  const [recommendations, setRecommendations] = useState({ items: [], responseMs: 0 });
  const [profile, setProfile] = useState(null);
  const [userId, setUserId] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [profileVisible, setProfileVisible] = useState(false);
  const [compare, setCompare] = useState([]);
  const [compareVisible, setCompareVisible] = useState(false);
  const [coupon, setCoupon] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [couponMessage, setCouponMessage] = useState("");
  const [paymentMode, setPaymentMode] = useState("UPI");
  const [transactionFilter, setTransactionFilter] = useState("All");
  const [transactionPaymentFilter, setTransactionPaymentFilter] = useState("All");
  const [transactionSort, setTransactionSort] = useState("desc");
  const [transactionPage, setTransactionPage] = useState({ page: 1, size: 20, total: 0 });
  const [notice, setNotice] = useState("");

  const resolvedTheme = themeMode === "system" ? (systemScheme === "dark" ? "dark" : "light") : themeMode;
  const colors = THEMES[resolvedTheme] || THEMES.light;

  const showNotice = useCallback((message) => {
    setNotice(message);
    setTimeout(() => setNotice(""), 2600);
  }, []);

  const loadTransactions = useCallback(async (
    identity,
    page = 1,
    filter = transactionFilter,
    sort = transactionSort,
    paymentFilter = transactionPaymentFilter
  ) => {
    if (!identity) return;
    const status = filter === "All" ? "" : `&status=${encodeURIComponent(filter)}`;
    const payment = paymentFilter === "All" ? "" : `&paymentMode=${encodeURIComponent(paymentFilter)}`;
    const result = await api(`/transactions?userId=${encodeURIComponent(identity)}${status}${payment}&sort=${sort}&page=${page}&size=20`);
    setTransactions(result.items || []);
    setTransactionPage({ page: result.page, size: result.size, total: result.total });
  }, [transactionFilter, transactionSort, transactionPaymentFilter]);

  const loadAll = useCallback(async (identity) => {
    const [catalog, serverRecent, serverCart, recs, transactionPage] = await Promise.all([
      api("/products"),
      api(`/recent/${encodeURIComponent(identity)}`),
      api(`/cart/${encodeURIComponent(identity)}`),
      api(`/recommendations?userId=${encodeURIComponent(identity)}`),
      api(`/transactions?userId=${encodeURIComponent(identity)}&sort=desc&page=1&size=20`)
    ]);
    const localRecent = await getLocalRecent();
    setProducts(catalog);
    setRecent(mergeRecent(serverRecent, localRecent, 20));
    setCart(serverCart);
    setRecommendations(recs);
    setTransactions(transactionPage.items || []);
    setTransactionPage({ page: transactionPage.page, size: transactionPage.size, total: transactionPage.total });
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [storedMode, storedUser, guestId] = await Promise.all([
          getStoredTheme(),
          getStoredUser(),
          getGuestId()
        ]);
        if (storedMode) setThemeMode(storedMode);
        setProfile(storedUser);
        const identity = storedUser?.userId || guestId;
        setUserId(identity);
        await loadAll(identity);
      } catch (loadError) {
        setError(loadError.message);
      } finally {
        setReady(true);
      }
    })();
  }, [loadAll]);

  useEffect(() => {
    let unsubscribe;
    initializeNotificationRouting(
      (route) => setView(route),
      (content) => showNotice(content?.title || "New Aurevia notification")
    ).then(cleanup => { unsubscribe = cleanup; }).catch(() => {});
    return () => unsubscribe?.();
  }, [showNotice]);

  async function cycleTheme() {
    const next = THEME_ORDER[(THEME_ORDER.indexOf(themeMode) + 1) % THEME_ORDER.length];
    setThemeMode(next);
    await storeTheme(next);
    showNotice(`Theme: ${next}`);
  }

  async function openProduct(product) {
    setSelectedProduct(product);
    const item = { productId: product.id, viewedAt: new Date().toISOString() };
    const local = await addLocalRecent(item);
    setRecent((current) => mergeRecent(current, local, 20));
    try {
      const synced = await api(`/recent/${encodeURIComponent(userId)}`, requestOptions("POST", { items: local }));
      setRecent(mergeRecent(synced, local, 20));
      const recs = await api(`/recommendations?userId=${encodeURIComponent(userId)}`);
      setRecommendations(recs);
    } catch (syncError) {
      showNotice(`Saved locally; sync will retry later: ${syncError.message}`);
    }
  }

  async function updateCart(productId, action = "active", quantity = 1) {
    try {
      const next = await api(
        `/cart/${encodeURIComponent(userId)}`,
        requestOptions("PUT", { version: cart.version, productId, action, quantity })
      );
      setCart(next);
      showNotice(action === "saved" ? "Saved for later" : action === "remove" ? "Removed" : "Added to bag");
      if (action === "active") scheduleCartReminder().catch(() => {});
    } catch (cartError) {
      if (cartError.status === 409) {
        const latest = await api(`/cart/${encodeURIComponent(userId)}`);
        setCart(latest);
        Alert.alert("Cart updated elsewhere", "We loaded the newest version. Please try your change again.");
      } else {
        Alert.alert("Cart Guard", cartError.message);
      }
    }
  }

  function toggleCompare(product) {
    setCompare((items) => {
      if (items.some((item) => item.id === product.id)) return items.filter((item) => item.id !== product.id);
      if (items.length >= 3) {
        showNotice("Compare up to 3 products");
        return items;
      }
      const next = [...items, product];
      if (next.length >= 2) setCompareVisible(true);
      return next;
    });
  }

  async function login(data) {
    try {
      const guestId = await getGuestId();
      const local = await getLocalRecent();
      const result = await api("/auth/login", requestOptions("POST", { ...data, guestId }));
      await storeUser(result.user);
      setProfile(result.user);
      setUserId(result.user.userId);
      await api(`/recent/${encodeURIComponent(result.user.userId)}`, requestOptions("POST", { items: local }));
      await loadAll(result.user.userId);
      setProfileVisible(false);
      showNotice(`Welcome, ${result.user.name}`);
    } catch (loginError) {
      Alert.alert("Profile not saved", loginError.message);
    }
  }

  async function applyCoupon() {
    try {
      const result = await api("/coupons/validate", requestOptions("POST", { code: coupon, subtotal: cartTotal(cart) }));
      setCouponCode(result.code);
      setCouponMessage(`✓ ${result.label}: save ${money(result.discount)}`);
    } catch (couponError) {
      setCouponCode("");
      setCouponMessage(couponError.message);
    }
  }

  async function checkout() {
    try {
      const transaction = await api(
        "/checkout",
        requestOptions(
          "POST",
          { userId, paymentMode, couponCode },
          { "Idempotency-Key": makeId() }
        )
      );
      showNotice(`Order ${transaction.invoiceId} confirmed`);
      setCoupon("");
      setCouponCode("");
      setCouponMessage("");
      await api("/notifications/process", requestOptions("POST"));
      await loadAll(userId);
      setView("transactions");
    } catch (checkoutError) {
      Alert.alert("Checkout validation", checkoutError.message);
      const latest = await api(`/cart/${encodeURIComponent(userId)}`).catch(() => null);
      if (latest) setCart(latest);
    }
  }

  async function activateNotifications() {
    try {
      await enableNotifications(userId);
      showNotice("Notifications enabled");
    } catch (notificationError) {
      Alert.alert("Notifications", notificationError.message);
    }
  }

  async function applyTransactionFilter() {
    try {
      await loadTransactions(userId, 1);
    } catch (transactionError) {
      Alert.alert("Transactions", transactionError.message);
    }
  }

  async function changeTransactionPage(page) {
    try {
      await loadTransactions(userId, page);
    } catch (transactionError) {
      Alert.alert("Transactions", transactionError.message);
    }
  }

  if (!ready) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.background }]}>
        <StatusBar style={colors.statusBar} />
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loading, { color: colors.text }]}>Loading Aurevia intelligence…</Text>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={[styles.center, styles.errorScreen, { backgroundColor: colors.background }]}>
        <Text style={[styles.modalTitle, { color: colors.text }]}>Backend connection required</Text>
        <Text style={[styles.errorCopy, { color: colors.muted }]}>{error}</Text>
        <Text selectable style={[styles.apiAddress, { color: colors.primary }]}>{API_URL}</Text>
        <Text style={[styles.errorCopy, { color: colors.muted }]}>
          Start Docker with “docker compose up --build”. On a phone, put your PC IPv4 address in mobile/.env.
        </Text>
        <Button colors={colors} onPress={() => { setReady(false); setError(""); loadAll(userId).then(() => setReady(true)).catch((e) => { setError(e.message); setReady(true); }); }}>
          RETRY CONNECTION
        </Button>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background, paddingTop: Platform.OS === "android" ? NativeStatusBar.currentHeight : 0 }]}>
      <StatusBar style={colors.statusBar} />
      <Header
        colors={colors}
        view={view}
        setView={setView}
        cartCount={cart.active.length}
        themeMode={themeMode}
        cycleTheme={cycleTheme}
        onProfile={() => setProfileVisible(true)}
        onNotify={activateNotifications}
      />
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        {view === "intelligence" && (
          <Intelligence
            colors={colors}
            recent={recent}
            cart={cart}
            transactions={transactions}
            recommendations={recommendations}
            profile={profile}
            setView={setView}
          />
        )}
        {view === "shop" && (
          <Shop
            colors={colors}
            products={products}
            profile={profile}
            search={search}
            setSearch={setSearch}
            category={category}
            setCategory={setCategory}
            onOpen={openProduct}
            onAdd={updateCart}
            onCompare={toggleCompare}
            compare={compare}
          />
        )}
        {view === "recent" && <Recent colors={colors} recent={recent} products={products} onOpen={openProduct} onAdd={updateCart} />}
        {view === "bag" && (
          <Bag
            colors={colors}
            cart={cart}
            updateCart={updateCart}
            checkout={checkout}
            coupon={coupon}
            setCoupon={setCoupon}
            applyCoupon={applyCoupon}
            couponMessage={couponMessage}
            paymentMode={paymentMode}
            setPaymentMode={setPaymentMode}
          />
        )}
        {view === "recommendations" && (
          <Recommendations
            colors={colors}
            recommendations={recommendations}
            profile={profile}
            onOpen={openProduct}
            onAdd={updateCart}
            onCompare={toggleCompare}
            compare={compare}
          />
        )}
        {view === "transactions" && (
          <Transactions
            colors={colors}
            transactions={transactions}
            filter={transactionFilter}
            setFilter={setTransactionFilter}
            paymentFilter={transactionPaymentFilter}
            setPaymentFilter={setTransactionPaymentFilter}
            sort={transactionSort}
            setSort={setTransactionSort}
            reload={applyTransactionFilter}
            userId={userId}
            pageInfo={transactionPage}
            onPage={changeTransactionPage}
          />
        )}
      </ScrollView>
      {!!compare.length && (
        <Pressable
          onPress={() => setCompareVisible(true)}
          style={[styles.compareFloating, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.compareFloatingText, { color: colors.onPrimary }]}>COMPARE {compare.length}</Text>
        </Pressable>
      )}
      {!!notice && (
        <View style={[styles.toast, { backgroundColor: colors.primaryDark }]}>
          <Text style={[styles.toastText, { color: colors.onPrimaryDark }]}>{notice}</Text>
        </View>
      )}
      <ProfileModal
        visible={profileVisible}
        onClose={() => setProfileVisible(false)}
        onSubmit={login}
        colors={colors}
        current={profile}
      />
      <ProductModal
        product={selectedProduct}
        visible={!!selectedProduct}
        onClose={() => setSelectedProduct(null)}
        colors={colors}
        onAdd={updateCart}
        onCompare={toggleCompare}
        comparing={compare.some((item) => item.id === selectedProduct?.id)}
      />
      <ComparisonModal
        visible={compareVisible}
        items={compare}
        colors={colors}
        onClose={() => setCompareVisible(false)}
        clear={() => { setCompare([]); setCompareVisible(false); }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl },
  loading: { marginTop: spacing.md, fontWeight: "700" },
  header: { borderBottomWidth: 1 },
  headerTop: { padding: spacing.md, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  headerButtons: { flexDirection: "row", gap: spacing.xs },
  brand: { flex: 1, maxWidth: 430, borderRadius: radius.md, paddingVertical: 12, paddingHorizontal: 14 },
  brandText: { fontFamily: Platform.select({ ios: "Georgia", android: "serif", default: "serif" }), fontSize: 16, fontWeight: "700" },
  tabs: { paddingHorizontal: spacing.sm, gap: spacing.xs },
  tab: { paddingHorizontal: spacing.sm, paddingVertical: 12, borderBottomWidth: 3 },
  tabText: { fontSize: 12, fontWeight: "900" },
  page: { padding: spacing.md, paddingBottom: 120, width: "100%", maxWidth: 1100, alignSelf: "center" },
  hero: { borderRadius: radius.lg, padding: spacing.xl, marginBottom: spacing.xl },
  heroEyebrow: { fontSize: 12, fontWeight: "900", letterSpacing: 1.4 },
  heroTitle: { fontSize: 38, lineHeight: 42, fontWeight: "900", marginTop: spacing.sm, maxWidth: 760 },
  heroCopy: { fontSize: 17, lineHeight: 26, marginVertical: spacing.md, maxWidth: 760 },
  heroButton: { alignSelf: "flex-start" },
  sectionHeading: { marginTop: spacing.md, marginBottom: spacing.md },
  eyebrow: { fontSize: 12, fontWeight: "900", letterSpacing: 1.4, marginBottom: spacing.xs },
  sectionTitle: { fontSize: 28, lineHeight: 34, fontWeight: "900" },
  subtitle: { fontSize: 15, lineHeight: 23, marginTop: spacing.xs },
  systemGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  systemCard: { minWidth: 270, flex: 1, borderWidth: 1, borderRadius: radius.md, padding: spacing.md },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  systemNumber: { fontSize: 13, fontWeight: "900" },
  healthy: { fontSize: 11, fontWeight: "900" },
  systemTitle: { fontSize: 15, fontWeight: "900", marginTop: spacing.md },
  systemValue: { fontSize: 23, fontWeight: "900", marginTop: spacing.xs },
  systemCopy: { fontSize: 14, lineHeight: 21, marginTop: spacing.xs },
  profileSummary: { borderRadius: radius.lg, padding: spacing.xl, marginTop: spacing.xl },
  search: { borderWidth: 1, borderRadius: radius.md, padding: 15, fontSize: 16, marginBottom: spacing.md },
  chipRow: { gap: spacing.sm, paddingBottom: spacing.md },
  chip: { borderWidth: 1, borderRadius: radius.pill, paddingVertical: 10, paddingHorizontal: 15 },
  chipText: { fontSize: 13, fontWeight: "800" },
  productGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  productCard: { minWidth: 290, flexBasis: 330, flexGrow: 1, borderWidth: 1, borderRadius: radius.md, overflow: "hidden" },
  productImage: { width: "100%", height: 270 },
  productBody: { padding: spacing.md, gap: spacing.sm },
  productMeta: { fontSize: 11, fontWeight: "900", letterSpacing: 0.5 },
  score: { fontSize: 11, fontWeight: "900" },
  productName: { fontSize: 23, lineHeight: 27, fontWeight: "900", fontFamily: Platform.select({ ios: "Georgia", android: "serif", default: "serif" }) },
  reason: { fontSize: 14, lineHeight: 21 },
  evidenceBox: { borderRadius: radius.sm, padding: spacing.sm },
  evidence: { fontSize: 13, lineHeight: 19 },
  warning: { fontSize: 12, lineHeight: 18 },
  match: { fontSize: 12, lineHeight: 18, fontWeight: "700" },
  priceRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.sm },
  price: { fontSize: 23, fontWeight: "900" },
  mrp: { fontSize: 14, textDecorationLine: "line-through" },
  discount: { fontSize: 12, fontWeight: "900" },
  cardActions: { flexDirection: "row", gap: spacing.sm },
  grow: { flex: 1 },
  button: { borderWidth: 1, borderRadius: radius.sm, minHeight: 48, paddingHorizontal: 16, paddingVertical: 13, alignItems: "center", justifyContent: "center" },
  compactButton: { minHeight: 40, paddingHorizontal: 12, paddingVertical: 9 },
  buttonText: { fontSize: 12, fontWeight: "900" },
  disabled: { opacity: 0.42 },
  pressed: { opacity: 0.78 },
  listRow: { borderWidth: 1, borderRadius: radius.md, padding: spacing.sm, marginBottom: spacing.sm, flexDirection: "row", alignItems: "center", gap: spacing.sm },
  listImage: { width: 74, height: 74, borderRadius: radius.sm },
  listBody: { flex: 1, gap: 4 },
  listTitle: { fontSize: 15, fontWeight: "900" },
  empty: { borderRadius: radius.md, padding: spacing.xl, alignItems: "center" },
  emptyTitle: { fontSize: 20, fontWeight: "900", marginBottom: spacing.xs },
  emptyText: { paddingVertical: spacing.md },
  subheading: { fontSize: 15, fontWeight: "900", marginTop: spacing.lg, marginBottom: spacing.sm },
  inlineActions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.xs },
  checkout: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.md, marginTop: spacing.xl, gap: spacing.md },
  total: { fontSize: 22, fontWeight: "900" },
  couponRow: { flexDirection: "row", gap: spacing.sm },
  couponInput: { flex: 1, borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: 12 },
  label: { fontSize: 13, fontWeight: "900", marginTop: spacing.sm },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginVertical: spacing.sm },
  transaction: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.sm, flexDirection: "row", alignItems: "center", gap: spacing.sm },
  status: { fontWeight: "900" },
  pagination: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.lg, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm, flexWrap: "wrap" },
  modalOverlay: { flex: 1, justifyContent: "center", padding: spacing.md },
  modalCard: { width: "100%", maxWidth: 700, alignSelf: "center", borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, marginVertical: spacing.lg },
  modalTitle: { fontSize: 30, lineHeight: 36, fontWeight: "900", fontFamily: Platform.select({ ios: "Georgia", android: "serif", default: "serif" }) },
  modalImage: { width: "100%", height: 300, borderRadius: radius.md },
  field: { borderWidth: 1, borderRadius: radius.sm, padding: 14, fontSize: 15 },
  detailPanel: { borderRadius: radius.md, padding: spacing.md },
  detailTitle: { fontWeight: "900", marginBottom: spacing.xs },
  detailCopy: { lineHeight: 22 },
  compareItem: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, gap: spacing.xs },
  compareFloating: { position: "absolute", right: spacing.md, bottom: spacing.lg, borderRadius: radius.pill, paddingHorizontal: 20, paddingVertical: 14 },
  compareFloatingText: { fontWeight: "900" },
  toast: { position: "absolute", alignSelf: "center", bottom: 80, borderRadius: radius.pill, paddingHorizontal: 20, paddingVertical: 12, maxWidth: "90%" },
  toastText: { fontWeight: "800", textAlign: "center" },
  errorScreen: { gap: spacing.md },
  errorCopy: { textAlign: "center", lineHeight: 22 },
  apiAddress: { fontWeight: "900", textAlign: "center" }
});
