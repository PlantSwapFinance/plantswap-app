import React, { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { CONTENT_ROUTES } from 'config/content/registry'
import useIsAdmin from 'hooks/useIsAdmin'
// Views included in the main bundle
import VerticalGardens from './views/VerticalGardens'
import Swap from './views/Swap'
import {
  RedirectDuplicateTokenIds,
  RedirectOldAddLiquidityPathStructure,
  RedirectToAddLiquidity,
} from './views/AddLiquidity/redirects'
import RedirectOldRemoveLiquidityPathStructure from './views/RemoveLiquidity/redirects'
import { RedirectPathToSwapOnly, RedirectToSwap } from './views/Swap/redirects'

// Route-based code splitting
// Only the vertical gardens and the swap are in the main bundle, because they are the most visited pages
const Home = lazy(() => import('./views/Home'))
const Farms = lazy(() => import('./views/Farms'))
const Market = lazy(() => import('./views/Market'))
const MarketSellNft = lazy(() => import('./views/Market/sellNft'))
const MarketBuyNft = lazy(() => import('./views/Market/buyNft'))
const MarketCreateAuction = lazy(() => import('./views/Market/createAuction'))
const MarketMakeOffer = lazy(() => import('./views/Market/makeOffer'))
const Gardens = lazy(() => import('./views/Gardens'))
const Foundation = lazy(() => import('./views/Foundation'))
const CollectiblesFarms = lazy(() => import('./views/CollectiblesFarms'))
const FoundationProposal = lazy(() => import('./views/Foundation/Proposal'))
const Donate = lazy(() => import('./views/Foundation/Donate'))
const FoundationBuy = lazy(() => import('./views/Foundation/Buy'))
const FoundationCreateProposal = lazy(() => import('./views/Foundation/CreateProposal'))
const Pools = lazy(() => import('./views/Pools'))
const NotFound = lazy(() => import('./views/NotFound'))
const Collectibles = lazy(() => import('./views/Collectibles'))
const Teams = lazy(() => import('./views/Teams'))
const Team = lazy(() => import('./views/Teams/Team'))
const Profile = lazy(() => import('./views/Profile'))

const DevelopmentFund = lazy(() => import('./views/DevelopmentFund'))
const DevelopmentFundSplit = lazy(() => import('./views/DevelopmentFund/Split'))
const Project = lazy(() => import('./views/Project'))
const Roadmap = lazy(() => import('./views/Roadmap'))
const Tree = lazy(() => import('./views/Tree'))
const Vote = lazy(() => import('./views/Vote'))
const ContactUs = lazy(() => import('./views/ContactUs'))
const Documentation = lazy(() => import('./views/Documentation'))
const ContentPage = lazy(() => import('./views/ContentPage'))

const AddLiquidity = lazy(() => import('./views/AddLiquidity'))
const Liquidity = lazy(() => import('./views/Pool'))
const PoolFinder = lazy(() => import('./views/PoolFinder'))
const RemoveLiquidity = lazy(() => import('./views/RemoveLiquidity'))

// Reachable with the admin wallet only
const Dashboard = lazy(() => import('./views/Dashboard'))
const Voting = lazy(() => import('./views/Voting'))
const Proposal = lazy(() => import('./views/Voting/Proposal'))
const CreateProposal = lazy(() => import('./views/Voting/CreateProposal'))

interface AppRoutesProps {
  userId: string
}

/**
 * Every route of the app. `scripts/checkDiscoverability.ts` reads the paths from this file,
 * so keep them as literal `<Route path="...">` elements.
 */
const AppRoutes: React.FC<AppRoutesProps> = ({ userId }) => {
  const isAdmin = useIsAdmin()

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/farms/*" element={<Farms />} />
      <Route path="/gardens/*" element={<Gardens tokenMode />} />
      <Route path="/verticalGardens/*" element={<VerticalGardens />} />
      <Route path="/collectiblesFarms/*" element={<CollectiblesFarms />} />
      <Route path="/foundation" element={<Foundation />} />
      <Route path="/foundation/proposal/create" element={<FoundationCreateProposal />} />
      <Route path="/foundation/donate" element={<Donate />} />
      <Route path="/foundation/buy" element={<FoundationBuy />} />
      <Route path="/foundation/nonprofit/:id" element={<FoundationProposal />} />
      <Route path="/foundation/proposal/:id" element={<FoundationProposal />} />
      <Route path="/pools/*" element={<Pools />} />
      <Route path="/collectibles/*" element={<Collectibles />} />
      <Route path="/market/*" element={<Market />} />
      <Route path="/market/sellNft" element={<MarketSellNft />} />
      <Route path="/market/sellNft/:id" element={<MarketSellNft />} />
      <Route path="/market/buyNft" element={<MarketBuyNft />} />
      <Route path="/market/buyNft/:id" element={<MarketBuyNft />} />
      <Route path="/market/createAuction" element={<MarketCreateAuction />} />
      <Route path="/market/createAuction/:id" element={<MarketCreateAuction />} />
      <Route path="/market/makeOffer" element={<MarketMakeOffer />} />
      <Route path="/market/makeOffer/:id" element={<MarketMakeOffer />} />
      <Route path="/teams" element={<Teams />} />
      <Route path="/teams/:id" element={<Team />} />
      <Route path="/profile/*" element={<Profile />} />
      <Route path="/developmentFund" element={<DevelopmentFund />} />
      <Route path="/developmentFund/split" element={<DevelopmentFundSplit />} />
      <Route path="/project" element={<Project />} />
      <Route path="/roadmap" element={<Roadmap />} />
      <Route path="/tree" element={<Tree />} />
      <Route path="/vote" element={<Vote />} />
      <Route path="/contact-us" element={<ContactUs />} />
      <Route path="/documentation" element={<Documentation />} />
      {CONTENT_ROUTES.map(({ path }) => (
        <Route key={path} path={path} element={<ContentPage />} />
      ))}

      {isAdmin && (
        <>
          <Route path="/dashboard/*" element={<Dashboard userId={userId} />} />
          <Route path="/voting" element={<Voting />} />
          <Route path="/voting/proposal/create" element={<CreateProposal />} />
          <Route path="/voting/proposal/:id" element={<Proposal />} />
        </>
      )}

      {/* These components read their route params/navigation via hooks */}
      <Route path="/swap" element={<Swap />} />
      <Route path="/swap/:outputCurrency" element={<RedirectToSwap />} />
      <Route path="/send" element={<RedirectPathToSwapOnly />} />
      <Route path="/find" element={<PoolFinder />} />
      <Route path="/liquidity" element={<Liquidity />} />
      <Route path="/create" element={<RedirectToAddLiquidity />} />
      <Route path="/add" element={<AddLiquidity />} />
      <Route path="/add/:currencyIdA" element={<RedirectOldAddLiquidityPathStructure />} />
      <Route path="/add/:currencyIdA/:currencyIdB" element={<RedirectDuplicateTokenIds />} />
      <Route path="/create/:currencyIdA" element={<RedirectOldAddLiquidityPathStructure />} />
      <Route path="/create/:currencyIdA/:currencyIdB" element={<RedirectDuplicateTokenIds />} />
      <Route path="/remove/:tokens" element={<RedirectOldRemoveLiquidityPathStructure />} />
      <Route path="/remove/:currencyIdA/:currencyIdB" element={<RemoveLiquidity />} />

      {/* Redirect */}
      <Route path="/pool" element={<Navigate to="/liquidity" replace />} />
      <Route path="/staking" element={<Navigate to="/gardens" replace />} />
      <Route path="/syrup" element={<Navigate to="/pools" replace />} />
      <Route path="/nft" element={<Navigate to="/collectibles" replace />} />
      <Route path="/tools" element={<Navigate to="/documentation" replace />} />

      {/* 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default AppRoutes
