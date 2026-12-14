<template>
  <Teleport v-if="canTeleport" to="body">
    <Transition name="cart-fade">
      <div
        v-if="modelValue"
        class="fixed inset-0 z-[60] flex justify-end bg-lumia-ink/45 backdrop-blur-[10px]"
        @click.self="$emit('update:modelValue', false)"
      >
        <Transition name="cart-slide">
          <aside
            v-if="modelValue"
            class="flex h-[100dvh] w-full max-w-[min(100vw,440px)] flex-col bg-lumia-canvas shadow-[0_25px_80px_-20px_rgba(15,15,15,0.35)]"
            @click.stop
          >
            <header
              class="relative shrink-0 border-b border-lumia-ink/[0.06] bg-gradient-to-b from-lumia-cream/50 to-lumia-canvas px-4 pb-3 pt-4 backdrop-blur-xl sm:px-6 sm:pb-4 sm:pt-5"
            >
              <div
                class="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-lumia-gold/60 to-transparent"
              />
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <p
                    class="font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-lumia-gold/80"
                  >
                    Mini checkout
                  </p>
                  <h2
                    class="mt-0.5 flex flex-wrap items-baseline gap-2 font-display text-xl font-semibold text-lumia-ink sm:mt-1 sm:text-2xl"
                  >
                    Tu carrito
                    <span v-if="countLabel" class="text-lg font-medium text-lumia-ink/45"
                      >({{ countLabel }})</span
                    >
                  </h2>
                  <p
                    v-if="lineItems.length"
                    class="mt-1 line-clamp-2 text-[11px] leading-snug text-lumia-ink/50 sm:text-xs"
                  >
                    {{ lineItems.length }} {{ lineItems.length === 1 ? 'producto' : 'productos' }} · Pago con
                    el vendedor
                  </p>
                </div>
                <button
                  type="button"
                  class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-lumia-ink/[0.07] bg-white/70 text-lumia-ink/55 transition hover:border-lumia-gold/35 hover:bg-lumia-beige/45 hover:text-lumia-ink active:scale-[0.96]"
                  aria-label="Cerrar carrito"
                  @click="$emit('update:modelValue', false)"
                >
                  <IconX class="h-5 w-5 stroke-[1.25]" />
                </button>
              </div>
            </header>

            <div
              v-if="!lineItems.length"
              class="flex flex-1 flex-col items-center justify-center px-6 text-center"
            >
              <div
                class="flex h-16 w-16 items-center justify-center rounded-full bg-lumia-cream/80 text-2xl ring-1 ring-lumia-gold/20"
              >
                🕯️
              </div>
              <p class="mt-6 font-display text-xl text-lumia-ink">Tu carrito está vacío</p>
              <p class="mt-2 max-w-xs text-sm leading-relaxed text-lumia-ink/55">
                Explora la colección y añade tus velas favoritas.
              </p>
              <BaseButton
                to="/products"
                variant="secondary"
                class="mt-8"
                @click="$emit('update:modelValue', false)"
              >
                Explorar catálogo
              </BaseButton>
            </div>

            <div v-else class="flex min-h-0 flex-1 flex-col">
              <div
                class="cart-drawer-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6"
              >
                <TransitionGroup name="cart-line" tag="ul" class="space-y-3">
                  <li
                    v-for="item in lineItems"
                    :key="item.sku"
                    class="group relative overflow-hidden rounded-2xl border border-lumia-ink/[0.06] bg-white shadow-[0_1px_0_rgba(255,255,255,0.8)_inset]"
                  >
                    <div class="flex gap-2.5 p-2.5 sm:gap-3 sm:p-3 md:gap-4 md:p-3.5">
                      <NuxtLink
                        :to="`/products/${item.productSlug}`"
                        class="relative h-[4.5rem] w-[3.75rem] shrink-0 overflow-hidden rounded-lg bg-lumia-beige/40 ring-1 ring-lumia-ink/[0.05] sm:h-[5.75rem] sm:w-[4.5rem] sm:rounded-xl"
                        @click="$emit('update:modelValue', false)"
                      >
                        <ProductShopImage
                          :src="resolveProductImageSrc(item.productSlug, item.imagePath ?? '')"
                          :alt="item.productName"
                          class="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                          sizes="72px"
                          loading="lazy"
                        />
                      </NuxtLink>

                      <div class="flex min-w-0 flex-1 flex-col">
                        <div class="flex items-start justify-between gap-2">
                          <div class="min-w-0">
                            <NuxtLink
                              :to="`/products/${item.productSlug}`"
                              class="line-clamp-2 font-display text-[13px] font-semibold leading-snug text-lumia-ink transition hover:text-lumia-gold sm:text-[15px]"
                              @click="$emit('update:modelValue', false)"
                            >
                              {{ item.productName }}
                            </NuxtLink>
                            <p
                              v-if="item.variantLabel"
                              class="mt-1 line-clamp-2 text-[12px] font-medium text-lumia-ink/55"
                            >
                              {{ item.variantLabel }}
                            </p>
                          </div>
                          <button
                            type="button"
                            class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lumia-ink/35 transition hover:bg-lumia-ink/[0.05] hover:text-rose-600 active:scale-[0.94]"
                            aria-label="Quitar producto"
                            @click="removeLine(item.sku)"
                          >
                            <IconTrash class="h-4 w-4 stroke-[1.35]" />
                          </button>
                        </div>

                        <div
                          class="mt-auto flex flex-col gap-2 pt-2 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-3 sm:pt-3"
                        >
                          <div
                            class="flex w-fit max-w-full items-center gap-0.5 rounded-full border border-lumia-ink/[0.08] bg-lumia-cream/40 p-0.5"
                          >
                            <button
                              type="button"
                              class="flex h-10 w-10 items-center justify-center rounded-full text-lumia-ink/70 transition hover:bg-white active:scale-[0.94] disabled:opacity-35 sm:h-11 sm:w-11"
                              aria-label="Reducir cantidad"
                              :disabled="item.quantity <= 1 || isQtyUpdating(item.sku)"
                              @click="updateQty(item.sku, item.quantity - 1)"
                            >
                              <IconMinus class="h-4 w-4 stroke-[1.35]" />
                            </button>
                            <span
                              class="relative min-w-[2rem] text-center font-display text-[15px] font-semibold tabular-nums text-lumia-ink"
                            >
                              <IconLoader2
                                v-if="isQtyUpdating(item.sku)"
                                class="mx-auto h-4 w-4 animate-spin text-lumia-ink/45"
                                stroke-width="1.35"
                              />
                              <span v-else>{{ item.quantity }}</span>
                            </span>
                            <button
                              type="button"
                              class="flex h-10 w-10 items-center justify-center rounded-full text-lumia-ink/70 transition hover:bg-white active:scale-[0.94] disabled:opacity-35 sm:h-11 sm:w-11"
                              aria-label="Aumentar cantidad"
                              :disabled="isQtyUpdating(item.sku)"
                              @click="updateQty(item.sku, item.quantity + 1)"
                            >
                              <IconPlus class="h-4 w-4 stroke-[1.35]" />
                            </button>
                          </div>

                          <div class="flex items-end justify-between gap-2 sm:block sm:text-right">
                            <p
                              v-if="item.originalUnitPrice && item.originalUnitPrice > item.unitPrice"
                              class="text-[10px] font-medium text-lumia-ink/35 line-through"
                            >
                              {{ formatPrice(item.originalUnitPrice, item.currency) }}
                            </p>
                            <p
                              class="text-[10px] font-medium uppercase tracking-wide text-lumia-ink/38 sm:text-[11px]"
                            >
                              {{ formatPrice(item.unitPrice, item.currency) }} c/u
                              <span v-if="item.promotionPercentOff" class="ml-1 text-lumia-gold"
                                >−{{ item.promotionPercentOff }}%</span
                              >
                            </p>
                            <p
                              class="font-display text-base font-semibold tabular-nums text-lumia-ink sm:text-[17px]"
                            >
                              {{ formatPrice(item.unitPrice * item.quantity, item.currency) }}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div
                      class="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-lumia-gold/30 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    />
                  </li>
                </TransitionGroup>
              </div>

              <footer
                class="shrink-0 border-t border-lumia-ink/[0.07] bg-lumia-canvas/[0.97] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-12px_40px_-16px_rgba(43,43,43,0.12)] backdrop-blur-xl sm:px-6 lg:pb-[max(1rem,env(safe-area-inset-bottom))] lg:pt-4"
              >
                <!-- Móvil: desglose colapsable para dejar espacio a los productos -->
                <details class="group mb-3 lg:hidden">
                  <summary
                    class="flex cursor-pointer list-none flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-xl border border-lumia-ink/[0.07] bg-white/70 px-2.5 py-2 text-sm sm:gap-3 sm:px-3 sm:py-2.5 [&::-webkit-details-marker]:hidden"
                  >
                    <span class="shrink-0 font-medium text-lumia-ink/70">Desglose y envío</span>
                    <span class="flex min-w-0 items-center gap-1.5 sm:gap-2">
                      <span
                        class="truncate font-display text-sm font-semibold tabular-nums text-lumia-ink sm:text-base"
                      >
                        {{ formatPrice(shippingQuote.grandTotal, currency) }}
                      </span>
                      <IconChevronDown
                        class="h-4 w-4 text-lumia-ink/40 transition group-open:rotate-180"
                        stroke-width="1.35"
                      />
                    </span>
                  </summary>
                  <div class="mt-3 space-y-3">
                    <CartShippingProgress
                      v-if="freeShippingThreshold > 0"
                      :subtotal="lineTotal"
                      :threshold="freeShippingThreshold"
                      :remaining-label="freeShippingRemainingLabel"
                    />
                    <div
                      class="rounded-xl border border-amber-200/90 bg-gradient-to-br from-amber-50 to-amber-50/40 px-3 py-2.5"
                    >
                      <div class="flex gap-2.5">
                        <IconTruckDelivery
                          class="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                          stroke-width="1.35"
                        />
                        <div>
                          <p class="text-xs font-semibold text-amber-900">
                            {{ CART_SHIPPING_WARNING_TITLE }}
                          </p>
                          <p class="mt-0.5 text-[11px] leading-relaxed text-amber-800/90">
                            {{ CART_SHIPPING_WARNING_MESSAGE }}
                          </p>
                        </div>
                      </div>
                    </div>
                    <CartDrawerTotals
                      :line-total="lineTotal"
                      :shipping-quote="shippingQuote"
                      :currency="currency"
                      :shipping-row-label="shippingRowLabel"
                    />
                  </div>
                </details>

                <!-- Desktop: desglose siempre visible -->
                <div class="hidden lg:block">
                  <CartShippingProgress
                    v-if="freeShippingThreshold > 0"
                    class="mb-4"
                    :subtotal="lineTotal"
                    :threshold="freeShippingThreshold"
                    :remaining-label="freeShippingRemainingLabel"
                  />

                  <div
                    class="rounded-xl border border-amber-200/90 bg-gradient-to-br from-amber-50 to-amber-50/40 px-4 py-3"
                  >
                    <div class="flex gap-3">
                      <IconTruckDelivery class="mt-0.5 h-5 w-5 shrink-0 text-amber-700" stroke-width="1.35" />
                      <div>
                        <p class="text-sm font-semibold text-amber-900">{{ CART_SHIPPING_WARNING_TITLE }}</p>
                        <p class="mt-1 text-xs leading-relaxed text-amber-800/90">
                          {{ CART_SHIPPING_WARNING_MESSAGE }}
                        </p>
                      </div>
                    </div>
                  </div>

                  <CartDrawerTotals
                    class="mt-4"
                    :line-total="lineTotal"
                    :shipping-quote="shippingQuote"
                    :currency="currency"
                    :shipping-row-label="shippingRowLabel"
                  />

                  <ul class="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-lumia-ink/45">
                    <li class="flex items-center gap-1.5">
                      <IconShieldCheck class="h-3.5 w-3.5 text-lumia-gold/80" stroke-width="1.35" />
                      Pago seguro con el vendedor
                    </li>
                    <li class="flex items-center gap-1.5">
                      <IconPackage class="h-3.5 w-3.5 text-lumia-gold/80" stroke-width="1.35" />
                      Preparación artesanal
                    </li>
                  </ul>
                </div>

                <BaseButton
                  to="/checkout"
                  block
                  class="min-h-[48px] gap-2 text-[13px] font-semibold uppercase tracking-[0.12em] shadow-[0_14px_40px_-12px_rgba(15,15,15,0.4)] lg:mt-5 lg:min-h-[52px]"
                  @click="$emit('update:modelValue', false)"
                >
                  <IconLock class="h-4 w-4 opacity-90" stroke-width="1.35" aria-hidden="true" />
                  Finalizar compra
                </BaseButton>

                <NuxtLink
                  to="/cart"
                  class="mt-3 block py-1.5 text-center text-[13px] font-semibold text-lumia-ink/48 underline-offset-4 transition hover:text-lumia-ink hover:underline lg:mt-4 lg:py-2"
                  @click="$emit('update:modelValue', false)"
                >
                  Ver carrito completo
                </NuxtLink>
              </footer>
            </div>
          </aside>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import {
  IconChevronDown,
  IconLock,
  IconLoader2,
  IconMinus,
  IconPackage,
  IconPlus,
  IconShieldCheck,
  IconTrash,
  IconTruckDelivery,
  IconX,
} from '@tabler/icons-vue'
import {
  CART_SHIPPING_ROW_LABEL,
  CART_SHIPPING_WARNING_MESSAGE,
  CART_SHIPPING_WARNING_TITLE,
  buildFreeShippingRemainingLabel,
} from '~/utils/cart-shipping'

const props = defineProps<{ modelValue: boolean }>()
defineEmits<{ (e: 'update:modelValue', v: boolean): void }>()

const canTeleport = ref(false)
onMounted(() => {
  canTeleport.value = true
})
onBeforeUnmount(() => {
  canTeleport.value = false
})

const cart = useCart()
const { formatPrice } = useUtils()
const { quote, freeShippingRemaining } = useStoreShipping()
const { resolveProductImageSrc } = useProductImages()
const config = useRuntimeConfig()

const lineItems = computed(() => cart.items.value)
const lineTotal = computed(() => cart.total.value)
const shippingQuote = computed(() => quote(lineTotal.value))
const currency = computed(() => lineItems.value[0]?.currency ?? 'COP')
const countLabel = computed(() => {
  const n = cart.count.value
  return n > 0 ? String(n) : ''
})

const freeShippingThreshold = computed(() => Number(config.public.storeFreeShippingThreshold) || 0)
const freeShippingRemainingLabel = computed(() => {
  const threshold = freeShippingThreshold.value
  if (threshold <= 0) return ''
  const remaining = freeShippingRemaining(lineTotal.value)
  return buildFreeShippingRemainingLabel(remaining, formatPrice, currency.value)
})

const shippingRowLabel = computed(() => {
  const q = shippingQuote.value
  if (q.variable) return CART_SHIPPING_ROW_LABEL
  if (q.freeShipping) return 'Gratis'
  return formatPrice(q.shippingCost, currency.value)
})

function isQtyUpdating(sku: string) {
  return cart.isQtyUpdating(sku)
}

async function updateQty(sku: string, quantity: number) {
  await cart.updateLineQuantity({ sku }, quantity)
}

async function removeLine(sku: string) {
  await cart.removeItem(sku)
}

watch(
  () => props.modelValue,
  (open) => {
    if (open) void cart.fetchCart()
  },
)
</script>

<style scoped>
.cart-drawer-scroll {
  scrollbar-width: thin;
  scrollbar-color: rgba(43, 43, 43, 0.18) transparent;
}
.cart-drawer-scroll::-webkit-scrollbar {
  width: 6px;
}
.cart-drawer-scroll::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: rgba(43, 43, 43, 0.18);
}

.cart-fade-enter-active,
.cart-fade-leave-active {
  transition: opacity 0.28s ease;
}
.cart-fade-enter-from,
.cart-fade-leave-to {
  opacity: 0;
}

.cart-slide-enter-active,
.cart-slide-leave-active {
  transition: transform 0.38s cubic-bezier(0.22, 1, 0.36, 1);
}
.cart-slide-enter-from,
.cart-slide-leave-to {
  transform: translateX(105%);
}

.cart-line-move,
.cart-line-enter-active,
.cart-line-leave-active {
  transition: all 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}
.cart-line-enter-from {
  opacity: 0;
  transform: translateX(12px);
}
.cart-line-leave-to {
  opacity: 0;
  transform: translateX(-12px);
}
</style>
